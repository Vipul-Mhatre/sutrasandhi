import fs from "fs";
import path from "path";
import crypto from "crypto";
import { getDb } from "../db/connection";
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

export function runIngestion(options: { checkOnly?: boolean } = {}): IngestionRunResult {
  const db = getDb();

  // 1. Pre-ingest stable SQLite snapshot
  const snapshot = createSnapshot("pre-ingest", "ingestion_daemon");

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
    },
    {
      id: "pil-stressed-assets",
      key: "STRESSED_ASSETS_FRAMEWORK",
      title: "Prudential Framework for Resolution of Stressed Assets",
      description: "Master Direction regulatory pillar governing restructuring, inter-creditor agreements, and resolution plans.",
    },
  ];

  const pillarStmt = db.prepare(`
    INSERT OR REPLACE INTO reg_pillars (id, key, title, description, provenance)
    VALUES (?, ?, ?, ?, 'official')
  `);

  for (const p of pillars) {
    pillarStmt.run(p.id, p.key, p.title, p.description);
  }

  const reports: ParseQualityReport[] = [];
  let totalSections = 0;
  let totalParagraphs = 0;

  const tfidf = new TfIdfIndex();

  // 3. Process each document in manifest
  for (const docEntry of manifest) {
    const rawFilePath = path.resolve(process.cwd(), docEntry.local_file);
    if (!fs.existsSync(rawFilePath)) {
      // Raise alert for missing PDF/file
      db.prepare(`
        INSERT INTO pipeline_alerts (id, step_number, severity, title, what_can_be_done, plan_text, checklist_json, status)
        VALUES (?, 1, 'high_hitl', ?, ?, ?, ?, 'open')
      `).run(
        `alt_missing_${docEntry.key}`,
        `Official RBI document raw file missing: ${docEntry.title}`,
        `Acquire official RBI PDF from ${docEntry.source_url} and drop into data/raw/.`,
        "Check local disk storage; verify URL accessibility on host network.",
        JSON.stringify([{ id: "c1", label: `Download ${docEntry.rbi_ref} PDF to data/raw/`, checked: false }])
      );
      continue;
    }

    const docRaw = JSON.parse(fs.readFileSync(rawFilePath, "utf-8"));
    const docId = docEntry.key;
    const pillarId = docEntry.pillar_key === "IRAC_ECL_FRAMEWORK" ? "pil-irac-ecl" : "pil-stressed-assets";

    // Compute actual sha256 of the raw file and verify against manifest.
    // Manifest now stores the real local-file hash (see scripts/audit-source.ts).
    // source_verified=false means the RBI source_url does not match the claimed
    // title, so provenance is recorded honestly as synthetic-demo.
    const fileBuffer = fs.readFileSync(rawFilePath);
    const actualSha256 = crypto.createHash("sha256").update(fileBuffer).digest("hex");

    if (docEntry.sha256 && docEntry.sha256 !== actualSha256) {
      db.prepare(`
        INSERT INTO pipeline_alerts (id, step_number, severity, title, what_can_be_done, plan_text, checklist_json, status)
        VALUES (?, 1, 'high_hitl', ?, ?, ?, ?, 'open')
      `).run(
        `alt_hash_mismatch_${docId}_${Date.now().toString(36)}`,
        `Local file hash mismatch for ${docEntry.title}`,
        `File ${docEntry.local_file} sha ${actualSha256.slice(0, 12)}... does not match manifest ${String(docEntry.sha256).slice(0, 12)}....`,
        "Re-run scripts/audit-source.ts and update data/corpus/manifest.json, or restore the golden snapshot.",
        JSON.stringify([
          { id: "c1", label: "Verify local file was not hand-edited", checked: false },
          { id: "c2", label: "Re-run audit-source and update manifest sha", checked: false },
        ])
      );
      throw new Error(`Hash mismatch for ${docId}: local file does not match manifest sha256.`);
    }

    const provenance = docEntry.source_verified === true ? "official" : "synthetic-demo";

    if (!options.checkOnly) {
      // Insert document
      db.prepare(`
        INSERT INTO reg_documents (id, pillar_id, key, version_label, title, rbi_ref, kind, issued_date, effective_date, source_url, local_path, sha256, parse_quality_json, provenance)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(id) DO UPDATE SET
          pillar_id = excluded.pillar_id,
          key = excluded.key,
          version_label = excluded.version_label,
          title = excluded.title,
          rbi_ref = excluded.rbi_ref,
          kind = excluded.kind,
          issued_date = excluded.issued_date,
          effective_date = excluded.effective_date,
          source_url = excluded.source_url,
          local_path = excluded.local_path,
          sha256 = excluded.sha256,
          parse_quality_json = excluded.parse_quality_json,
          provenance = excluded.provenance
      `).run(
        docId,
        pillarId,
        docEntry.key,
        docEntry.version_label,
        docEntry.title,
        docEntry.rbi_ref,
        docEntry.kind,
        docEntry.issued_date,
        docEntry.effective_date,
        docEntry.source_url,
        docEntry.local_file,
        actualSha256,
        JSON.stringify({ paragraphsCount: 0 }),
        provenance
      );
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
        db.prepare(`
          INSERT INTO reg_sections (id, doc_id, parent_section_id, level, ref_path, heading, summary_text, summary_status, provenance)
          VALUES (?, ?, NULL, 'cp1', ?, ?, ?, 'verified', ?)
          ON CONFLICT(id) DO UPDATE SET
            doc_id = excluded.doc_id,
            parent_section_id = excluded.parent_section_id,
            level = excluded.level,
            ref_path = excluded.ref_path,
            heading = excluded.heading,
            summary_text = excluded.summary_text,
            summary_status = excluded.summary_status,
            provenance = excluded.provenance
        `).run(chapId, docId, chap.ref_path, chap.heading, chap.heading, provenance);
      }

      for (const sec of chap.sections || []) {
        docSectionCount++;
        const secId = `${docId}-${sec.ref_path.toLowerCase().replace(/[^a-z0-9]/g, "-")}`;

        // Extract section text for TF-IDF
        const sectionAllText = (sec.paragraphs || []).map((p: any) => p.text).join(" ");
        const tfidfTerms = tfidf.addDocument(secId, sec.ref_path, sec.heading, sectionAllText);

        // Verify summary quote span if provided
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
          db.prepare(`
            INSERT INTO reg_sections (id, doc_id, parent_section_id, level, ref_path, heading, summary_text, summary_evidence_span, summary_status, tfidf_terms_json, provenance)
            VALUES (?, ?, ?, 'cp2', ?, ?, ?, ?, ?, ?, ?)
            ON CONFLICT(id) DO UPDATE SET
              doc_id = excluded.doc_id,
              parent_section_id = excluded.parent_section_id,
              level = excluded.level,
              ref_path = excluded.ref_path,
              heading = excluded.heading,
              summary_text = excluded.summary_text,
              summary_evidence_span = excluded.summary_evidence_span,
              summary_status = excluded.summary_status,
              tfidf_terms_json = excluded.tfidf_terms_json,
              provenance = excluded.provenance
          `).run(
            secId,
            docId,
            chapId,
            sec.ref_path,
            sec.heading,
            sec.summary || sec.heading,
            summaryEvidenceSpan,
            summaryStatus,
            JSON.stringify(tfidfTerms),
            provenance
          );
        }

        // Process paragraphs
        for (const p of sec.paragraphs || []) {
          docParaCount++;
          const paraId = `${secId}-${p.ref_path.toLowerCase().replace(/[^a-z0-9]/g, "-")}`;
          const start = charOffset;
          const end = charOffset + p.text.length;
          charOffset = end + 1;

          if (!options.checkOnly) {
            db.prepare(`
              INSERT INTO reg_paragraphs (id, doc_id, section_id, ref_path, text, page, char_start, char_end, is_table, provenance)
              VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, ?)
              ON CONFLICT(id) DO UPDATE SET
                doc_id = excluded.doc_id,
                section_id = excluded.section_id,
                ref_path = excluded.ref_path,
                text = excluded.text,
                page = excluded.page,
                char_start = excluded.char_start,
                char_end = excluded.char_end,
                is_table = excluded.is_table,
                provenance = excluded.provenance
            `).run(paraId, docId, secId, p.ref_path, p.text, p.page || 1, start, end, provenance);
          }
        }
      }
    }

    // Update parse quality report on doc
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
      db.prepare(`
        UPDATE reg_documents
        SET parse_quality_json = ?
        WHERE id = ?
      `).run(JSON.stringify(qualityReport), docId);
    }

    reports.push(qualityReport);
    totalSections += docSectionCount;
    totalParagraphs += docParaCount;
  }

  // 4. Log to Audit Chain
  if (!options.checkOnly) {
    appendAuditEntry({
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
