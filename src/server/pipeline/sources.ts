import crypto from "crypto";
import { getSupabase } from "../db/supabase";
import { computeAlignments } from "./align";

export interface RegulatoryDocumentMetadata {
  id: string;
  pillarId: string;
  key: string;
  versionLabel: string;
  title: string;
  rbiRef: string;
  kind: string;
  issuedDate: string;
  effectiveDate: string | null;
  regulator: string;
  region: string;
  status: "in_force" | "not_yet_effective" | "repealed" | "replaced";
  provenance: string;
  parentDocId?: string;
  relationType?: string;
}

export interface IngestSourcePayload {
  regulator: string;
  pillarKey: string;
  pillarTitle?: string;
  title: string;
  refNumber: string;
  versionLabel: string;
  parentDocId?: string;
  publishedDate: string;
  effectiveDate?: string;
  inputMode: "upload" | "paste" | "url";
  content?: string;
  url?: string;
}

export interface ParsedClause {
  sectionRef: string;
  sectionTitle: string;
  paraRef: string;
  text: string;
  page: number;
}

/**
 * Parses raw text, HTML, or JSON into structured sections and paragraphs
 */
export function parseRegulatoryContent(
  rawContent: string,
  inputMode: "upload" | "paste" | "url"
): ParsedClause[] {
  const clauses: ParsedClause[] = [];
  const text = rawContent.trim();

  // 1. Check if content is JSON
  if (text.startsWith("{") || text.startsWith("[")) {
    try {
      const parsed = JSON.parse(text);
      if (Array.isArray(parsed)) {
        parsed.forEach((item: any, idx: number) => {
          clauses.push({
            sectionRef: item.sectionRef || item.chapter || `Section ${Math.floor(idx / 3) + 1}`,
            sectionTitle: item.sectionTitle || item.title || "Regulatory Requirements",
            paraRef: item.paraRef || item.ref || `${idx + 1}(1)`,
            text: item.text || item.content || JSON.stringify(item),
            page: item.page || 1,
          });
        });
        if (clauses.length > 0) return clauses;
      } else if (parsed.sections && Array.isArray(parsed.sections)) {
        parsed.sections.forEach((sec: any, sIdx: number) => {
          const secRef = sec.ref || `Section ${sIdx + 1}`;
          const secTitle = sec.title || `Requirements Part ${sIdx + 1}`;
          const paras = Array.isArray(sec.paragraphs) ? sec.paragraphs : [sec.text || ""];
          paras.forEach((pText: string, pIdx: number) => {
            if (pText && typeof pText === "string") {
              clauses.push({
                sectionRef: secRef,
                sectionTitle: secTitle,
                paraRef: `${sIdx + 1}(${pIdx + 1})`,
                text: pText.trim(),
                page: 1,
              });
            }
          });
        });
        if (clauses.length > 0) return clauses;
      }
    } catch {
      // not JSON, fallback to text/HTML parsing
    }
  }

  // 2. Parse HTML (strip tags, extract headings and paragraphs)
  if (text.includes("<") && text.includes(">")) {
    // Basic regex-based extraction of tags
    const headingRegex = /<(h[1-4])[^>]*>([\s\S]*?)<\/\1>/gi;
    const paraRegex = /<(p|li|blockquote)[^>]*>([\s\S]*?)<\/\1>/gi;

    let currentSectionRef = "General Provisions";
    let currentSectionTitle = "Regulatory Clauses";
    let pCount = 1;

    // Split text into tags sequence
    const blockRegex = /<(h[1-4]|p|li|blockquote)[^>]*>([\s\S]*?)<\/\1>/gi;
    let match;
    while ((match = blockRegex.exec(text)) !== null) {
      const tag = match[1].toLowerCase();
      const cleanContent = match[2].replace(/<[^>]+>/g, "").replace(/&nbsp;/g, " ").replace(/\s+/g, " ").trim();
      if (!cleanContent) continue;

      if (tag.startsWith("h")) {
        currentSectionRef = cleanContent.length > 40 ? cleanContent.slice(0, 40) + "…" : cleanContent;
        currentSectionTitle = cleanContent;
        pCount = 1;
      } else {
        clauses.push({
          sectionRef: currentSectionRef,
          sectionTitle: currentSectionTitle,
          paraRef: `${pCount}`,
          text: cleanContent,
          page: 1,
        });
        pCount++;
      }
    }

    if (clauses.length > 0) return clauses;
  }

  // 3. Plain Text Parsing: Split by numbered paragraphs or double newlines
  const lines = text.split(/\r?\n/);
  let currentSecRef = "Section 1";
  let currentSecTitle = "Core Obligations";
  let paraIndex = 1;
  let currentBuffer: string[] = [];

  const flushBuffer = () => {
    if (currentBuffer.length > 0) {
      const joined = currentBuffer.join(" ").trim();
      if (joined.length > 10) {
        clauses.push({
          sectionRef: currentSecRef,
          sectionTitle: currentSecTitle,
          paraRef: `${paraIndex}`,
          text: joined,
          page: 1,
        });
        paraIndex++;
      }
      currentBuffer = [];
    }
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) {
      flushBuffer();
      continue;
    }

    // Check if line looks like a heading (e.g., "1. Scope", "Chapter II", "Article 4", "Section 5 - AI")
    const isHeading =
      /^(chapter|part|section|article)\s+[ivxlcdm0-9]+/i.test(line) ||
      /^(\d+)\.\s+([A-Z][A-Za-z0-9\s,–-]+)$/.test(line) ||
      (line === line.toUpperCase() && line.length > 4 && line.length < 80);

    if (isHeading) {
      flushBuffer();
      currentSecRef = line.length > 36 ? line.slice(0, 36) + "…" : line;
      currentSecTitle = line;
      paraIndex = 1;
      continue;
    }

    // Numbered subclause like "4(1)" or "a)" or "1.2"
    if (/^(\d+\.\d+|\d+\([0-9a-z]+\)|[a-z]\))\s+/i.test(line)) {
      flushBuffer();
      const numMatch = line.match(/^(\d+\.\d+|\d+\([0-9a-z]+\)|[a-z]\))\s+(.*)$/i);
      if (numMatch) {
        clauses.push({
          sectionRef: currentSecRef,
          sectionTitle: currentSecTitle,
          paraRef: numMatch[1],
          text: numMatch[2].trim(),
          page: 1,
        });
        continue;
      }
    }

    currentBuffer.push(line);
  }
  flushBuffer();

  // If no structured clauses found, chunk whole text into reasonable paragraphs
  if (clauses.length === 0 && text.length > 0) {
    const chunks = text.split(/\n\n+/).filter((c) => c.trim().length > 0);
    chunks.forEach((chunk, i) => {
      clauses.push({
        sectionRef: "Section 1",
        sectionTitle: "Regulatory Requirements",
        paraRef: `1(${i + 1})`,
        text: chunk.trim(),
        page: 1,
      });
    });
  }

  return clauses;
}

/**
 * Ingests a new custom regulatory document into Supabase
 */
export async function ingestCustomDocument(payload: IngestSourcePayload) {
  const supabase = getSupabase();

  const regulator = payload.regulator.trim() || "Custom";
  const pillarKey = (payload.pillarKey || "GENERAL_REGULATION").toUpperCase().replace(/[^A-Z0-9_]/g, "_");
  const pillarTitle = payload.pillarTitle || payload.pillarKey || "General Regulatory Framework";
  const pillarId = `pil-${pillarKey.toLowerCase().slice(0, 24)}`;

  // 1. Ensure Pillar exists
  await supabase.from("reg_pillars").upsert(
    {
      id: pillarId,
      key: pillarKey,
      title: pillarTitle,
      description: `Regulatory Pillar for ${regulator}: ${pillarTitle}`,
      provenance: "custom-upload",
    },
    { onConflict: "id" }
  );

  // 2. Compute Document ID and SHA-256
  const cleanRef = payload.refNumber.trim() || `REF-${Date.now().toString(36).toUpperCase()}`;
  const docId = `doc-${regulator.toLowerCase().replace(/[^a-z0-9]/g, "")}-${cleanRef.toLowerCase().replace(/[^a-z0-9]/g, "-")}-${Date.now().toString(36)}`;
  const contentText = payload.content || (payload.url ? `Source fetched from ${payload.url}` : "");
  const sha256 = crypto.createHash("sha256").update(contentText).digest("hex");

  // Determine kind from version label
  const vLower = (payload.versionLabel || "").toLowerCase();
  let kind = "directions";
  if (vLower.includes("amend")) kind = "amendment";
  else if (vLower.includes("clarif")) kind = "clarification";
  else if (vLower.includes("repeal")) kind = "repeal";
  else if (vLower.includes("draft")) kind = "draft";

  const docRecord = {
    id: docId,
    pillar_id: pillarId,
    key: docId,
    version_label: payload.versionLabel || "v1",
    title: payload.title.trim(),
    rbi_ref: cleanRef,
    kind,
    issued_date: payload.publishedDate || new Date().toISOString().split("T")[0],
    effective_date: payload.effectiveDate || null,
    source_url: payload.url || null,
    local_path: null,
    sha256,
    parse_quality_json: JSON.stringify({
      regulator,
      region: regulator,
      inputMode: payload.inputMode,
      url: payload.url || null,
      ingestedAt: new Date().toISOString(),
    }),
    provenance: "custom-upload",
  };

  const { error: docError } = await supabase.from("reg_documents").upsert(docRecord, { onConflict: "id" });
  if (docError) {
    throw new Error(`Failed to insert document: ${docError.message}`);
  }

  // 3. Parse clauses
  const parsedClauses = parseRegulatoryContent(contentText, payload.inputMode);

  // Group by section
  const sectionMap = new Map<string, { id: string; ref: string; title: string }>();
  parsedClauses.forEach((cl, idx) => {
    const sKey = cl.sectionRef;
    if (!sectionMap.has(sKey)) {
      sectionMap.set(sKey, {
        id: `sec-${docId}-${idx + 1}`,
        ref: cl.sectionRef,
        title: cl.sectionTitle,
      });
    }
  });

  const sectionsToInsert = Array.from(sectionMap.values()).map((s) => ({
    id: s.id,
    doc_id: docId,
    level: "cp1",
    ref_path: s.ref,
    heading: s.title,
    summary_text: null,
    provenance: "custom-upload",
  }));

  if (sectionsToInsert.length > 0) {
    await supabase.from("reg_sections").upsert(sectionsToInsert, { onConflict: "id" });
  }

  const paragraphsToInsert = parsedClauses.map((cl, idx) => {
    const sec = sectionMap.get(cl.sectionRef);
    return {
      id: `para-${docId}-${idx + 1}`,
      doc_id: docId,
      section_id: sec?.id || null,
      ref_path: cl.paraRef || `${idx + 1}`,
      text: cl.text,
      page: cl.page || 1,
      char_start: idx * 100,
      char_end: idx * 100 + cl.text.length,
      provenance: "custom-upload",
    };
  });

  if (paragraphsToInsert.length > 0) {
    await supabase.from("reg_paragraphs").upsert(paragraphsToInsert, { onConflict: "id" });
  }

  // 4. Create Lineage relation if parentDocId provided
  if (payload.parentDocId && payload.parentDocId !== docId) {
    const relationId = `rel_${docId}_${payload.parentDocId}_${Date.now().toString(36)}`;
    const relType = kind === "repeal" ? "repeals" : "amends";
    await supabase.from("reg_relations").upsert(
      {
        id: relationId,
        src_doc_id: docId,
        target_doc_id: payload.parentDocId,
        rel_type: relType,
        target_raw: payload.parentDocId,
        effective_date: payload.effectiveDate || null,
        evidence_span: `Custom source ingestion: ${payload.title} ${relType} ${payload.parentDocId}`,
        status: "verified",
        extractor: "human",
        model_confidence: 1.0,
        provenance: "custom-upload",
      },
      { onConflict: "id" }
    );

    // Trigger pre-computation of alignment diff if possible
    try {
      await computeAlignments(payload.parentDocId, docId);
    } catch (alignErr) {
      console.warn("Pre-computing alignment warning:", alignErr);
    }
  }

  return {
    success: true,
    docId,
    title: payload.title,
    refNumber: cleanRef,
    regulator,
    parentDocId: payload.parentDocId || null,
    totalSections: sectionsToInsert.length,
    totalParagraphs: paragraphsToInsert.length,
  };
}
