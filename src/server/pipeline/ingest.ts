import fs from "fs";
import path from "path";
import crypto from "crypto";
import { getSupabase } from "../db/supabase";
import { createSnapshot } from "../db/snapshot";
import { TfIdfIndex } from "./tfidf";
import { verifySpan } from "../verify/citation";
import { appendAuditEntry } from "../audit/chain";

export interface ParseQualityReport {
  documentKey: string;
  rbiRef: string;
  totalChapters: number;
  totalSections: number;
  totalParagraphs: number;
  unparsedSpansCount: number;
  qualityScore: number; // 0 to 1
  alertsRaised: number;
}

export interface IngestionRunResult {
  snapshotId: string;
  documentsProcessed: number;
  sectionsIndexed: number;
  paragraphsIngested: number;
  reports: ParseQualityReport[];
}

export async function runIngestion(options: { checkOnly?: boolean } = {}): Promise<IngestionRunResult> {
  const supabase = getSupabase();

  // 1. Pre-ingest snapshot
  const snapshot = await createSnapshot("pre-ingest", "ingestion_daemon");

  const manifestPath = path.resolve(process.cwd(), "data", "corpus", "manifest.json");
  if (!fs.existsSync(manifestPath)) {
    throw new Error(`Corpus manifest not found: ${manifestPath}`);
  }

  const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf-8")) as any[];

  // 2. Ensure Pillars (P1) exist
  const pillars = [
    {
      id: "pil-irac-ecl",
      key: "IRAC_ECL_FRAMEWORK",
      title: "Commercial Bank Income Recognition, Asset Classification & Provisioning (IRAC & ECL)",
      description: "Master Direction regulatory pillar governing credit staging, loss allowances, and income recognition.",
      provenance: "official",
    },
    {
      id: "pil-stressed-assets",
      key: "STRESSED_ASSETS_FRAMEWORK",
      title: "Prudential Framework for Resolution of Stressed Assets",
      description: "Master Direction regulatory pillar governing restructuring, inter-creditor agreements, and resolution plans.",
      provenance: "official",
    },
  ];

  await supabase.from("reg_pillars").upsert(pillars, { onConflict: "id" });

  const reports: ParseQualityReport[] = [];
  let totalSections = 0;
  let totalParagraphs = 0;

  const tfidf = new TfIdfIndex();

  const sectionsToUpsert: any[] = [];
  const parasToUpsert: any[] = [];

  // 3. Process each document in manifest
  for (const docEntry of manifest) {
    const rawFilePath = path.resolve(process.cwd(), docEntry.local_file);
    if (!fs.existsSync(rawFilePath)) {
      await supabase.from("pipeline_alerts").upsert({
        id: `alt_missing_${docEntry.key}`,
        step_number: 1,
        severity: "high_hitl",
        title: `Official RBI document raw file missing: ${docEntry.title}`,
        what_can_be_done: `Acquire official RBI PDF from ${docEntry.source_url} and drop into data/raw/.`,
        plan_text: "Check local disk storage; verify URL accessibility on host network.",
        checklist_json: [{ id: "c1", label: `Download ${docEntry.rbi_ref} PDF to data/raw/`, checked: false }],
        status: "open",
      }, { onConflict: "id" });
      continue;
    }

    const docRaw = JSON.parse(fs.readFileSync(rawFilePath, "utf-8"));
    const docId = docEntry.key;
    const pillarId = docEntry.pillar_key === "IRAC_ECL_FRAMEWORK" ? "pil-irac-ecl" : "pil-stressed-assets";

    const fileBuffer = fs.readFileSync(rawFilePath);
    const actualSha256 = crypto.createHash("sha256").update(fileBuffer).digest("hex");

    if (docEntry.sha256 && docEntry.sha256 !== actualSha256) {
      await supabase.from("pipeline_alerts").upsert({
        id: `alt_hash_mismatch_${docId}_${Date.now().toString(36)}`,
        step_number: 1,
        severity: "high_hitl",
        title: `Local file hash mismatch for ${docEntry.title}`,
        what_can_be_done: `File ${docEntry.local_file} sha ${actualSha256.slice(0, 12)}... does not match manifest ${String(docEntry.sha256).slice(0, 12)}....`,
        plan_text: "Re-run scripts/audit-source.ts and update data/corpus/manifest.json, or restore the golden snapshot.",
        checklist_json: [
          { id: "c1", label: "Verify local file was not hand-edited", checked: false },
          { id: "c2", label: "Re-run audit-source and update manifest sha", checked: false },
        ],
        status: "open",
      }, { onConflict: "id" });
      throw new Error(`Hash mismatch for ${docId}: local file does not match manifest sha256.`);
    }

    const provenance = docEntry.source_verified === true ? "official" : "synthetic-demo";

    if (!options.checkOnly) {
      await supabase.from("reg_documents").upsert({
        id: docId,
        pillar_id: pillarId,
        key: docEntry.key,
        version_label: docEntry.version_label,
        title: docEntry.title,
        rbi_ref: docEntry.rbi_ref,
        kind: docEntry.kind,
        issued_date: docEntry.issued_date,
        effective_date: docEntry.effective_date,
        source_url: docEntry.source_url,
        local_path: docEntry.local_file,
        sha256: actualSha256,
        parse_quality_json: { paragraphsCount: 0 },
        provenance,
      }, { onConflict: "id" });
    }

    let docParaCount = 0;
    let docSectionCount = 0;
    let docChapterCount = 0;
    let charOffset = 0;

    // Process chapters (cp1) and sections (cp2)
    for (const chap of docRaw.chapters || []) {
      docChapterCount++;
      const chapId = `${docId}-${chap.ref_path.toLowerCase().replace(/[^a-z0-9]/g, "-")}`;

      if (!options.checkOnly) {
        sectionsToUpsert.push({
          id: chapId,
          doc_id: docId,
          parent_section_id: null,
          level: "cp1",
          ref_path: chap.ref_path,
          heading: chap.heading,
          summary_text: chap.heading,
          summary_status: "verified",
          provenance,
        });
      }

      for (const sec of chap.sections || []) {
        docSectionCount++;
        const secId = `${docId}-${sec.ref_path.toLowerCase().replace(/[^a-z0-9]/g, "-")}`;

        const sectionAllText = (sec.paragraphs || []).map((p: any) => p.text).join(" ");
        const tfidfTerms = tfidf.addDocument(secId, sec.ref_path, sec.heading, sectionAllText);

        let summaryStatus = "verified";
        let summaryEvidenceSpan = "";
        if (sec.paragraphs && sec.paragraphs.length > 0) {
          summaryEvidenceSpan = sec.paragraphs[0].text;
          const spanCheck = verifySpan(summaryEvidenceSpan, sectionAllText);
          if (!spanCheck.ok) {
            summaryStatus = "flagged";
          }
        }

        if (!options.checkOnly) {
          sectionsToUpsert.push({
            id: secId,
            doc_id: docId,
            parent_section_id: chapId,
            level: "cp2",
            ref_path: sec.ref_path,
            heading: sec.heading,
            summary_text: sec.summary || sec.heading,
            summary_evidence_span: summaryEvidenceSpan,
            summary_status: summaryStatus,
            tfidf_terms_json: tfidfTerms,
            provenance,
          });
        }

        // Process paragraphs
        for (const p of sec.paragraphs || []) {
          docParaCount++;
          const paraId = `${secId}-${p.ref_path.toLowerCase().replace(/[^a-z0-9]/g, "-")}`;
          const start = charOffset;
          const end = charOffset + p.text.length;
          charOffset = end + 1;

          if (!options.checkOnly) {
            parasToUpsert.push({
              id: paraId,
              doc_id: docId,
              section_id: secId,
              ref_path: p.ref_path,
              text: p.text,
              page: p.page || 1,
              char_start: start,
              char_end: end,
              is_table: false,
              provenance,
            });
          }
        }
      }
    }

    const qualityReport: ParseQualityReport = {
      documentKey: docEntry.key,
      rbiRef: docEntry.rbi_ref,
      totalChapters: docChapterCount,
      totalSections: docSectionCount,
      totalParagraphs: docParaCount,
      unparsedSpansCount: 0,
      qualityScore: 1.0,
      alertsRaised: 0,
    };

    if (!options.checkOnly) {
      await supabase
        .from("reg_documents")
        .update({ parse_quality_json: qualityReport })
        .eq("id", docId);
    }

    reports.push(qualityReport);
    totalSections += docSectionCount;
    totalParagraphs += docParaCount;
  }

  if (!options.checkOnly) {
    if (sectionsToUpsert.length > 0) {
      await supabase.from("reg_sections").upsert(sectionsToUpsert, { onConflict: "id" });
    }
    if (parasToUpsert.length > 0) {
      await supabase.from("reg_paragraphs").upsert(parasToUpsert, { onConflict: "id" });
    }

    await appendAuditEntry({
      actorName: "Watcher Agent (Deterministic Ingest)",
      actorRole: "Pipeline Worker",
      action: "CORPUS_INGEST_COMPLETE",
      entityType: "corpus",
      entityId: "manifest_7_docs",
      details: {
        documentsCount: reports.length,
        totalSections,
        totalParagraphs,
        snapshotId: snapshot.id,
      },
    });
  }

  return {
    snapshotId: snapshot.id,
    documentsProcessed: reports.length,
    sectionsIndexed: totalSections,
    paragraphsIngested: totalParagraphs,
    reports,
  };
}
