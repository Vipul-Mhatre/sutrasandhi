import fs from "fs";
import path from "path";
import { getSupabase } from "../src/server/db/supabase";
import { normalizeText } from "../src/server/verify/citation";
import { appendAuditEntry } from "../src/server/audit/chain";

interface GroundingItem {
  key: string;
  paragraphs: number;
  groundedInRealPdf: number;
  groundingPct: number;
  realPdfAvailable: boolean;
  realPdfTitle: string | null;
  note: string;
}

/**
 * Grounds synthetic corpus paragraphs against genuine RBI PDF text.
 */
export async function groundParagraphs(): Promise<{ items: GroundingItem[]; outputPath: string }> {
  const root = process.cwd();
  const supabase = getSupabase();

  const pagesPath = path.join(root, "data", "eval", "pdf-pages.json");
  const pagesData = fs.existsSync(pagesPath)
    ? (JSON.parse(fs.readFileSync(pagesPath, "utf-8")) as {
        docs: Array<{ key: string; pdfSha256: string; pages: Array<{ page: number; text: string }> }>;
      })
    : { docs: [] as Array<{ key: string; pdfSha256: string; pages: Array<{ page: number; text: string }> }> };

  const auditPath = path.join(root, "data", "eval", "source-audit.json");
  const audit = fs.existsSync(auditPath)
    ? (JSON.parse(fs.readFileSync(auditPath, "utf-8")) as {
        items: Array<{ key: string; actualRbiTitle: string | null; actualPdfUrl: string | null }>;
      })
    : { items: [] as Array<{ key: string; actualRbiTitle: string | null; actualPdfUrl: string | null }> };
  const auditByKey = new Map(audit.items.map((i) => [i.key, i]));

  // Refresh rbi_pdf_pages from extracted JSON (idempotent)
  await supabase.from("rbi_pdf_pages").delete().neq("id", 0);
  const now = new Date().toISOString();
  const pagesToInsert: any[] = [];
  for (const d of pagesData.docs) {
    const url = auditByKey.get(d.key)?.actualPdfUrl || "";
    for (const p of d.pages) {
      pagesToInsert.push({
        doc_key: d.key,
        page_no: p.page,
        char_count: p.text.length,
        text: p.text,
        pdf_sha256: d.pdfSha256,
        pdf_url: url,
        extracted_at: now,
      });
    }
  }

  if (pagesToInsert.length > 0) {
    await supabase.from("rbi_pdf_pages").insert(pagesToInsert);
  }

  const pdfTextByKey = new Map(
    pagesData.docs.map((d) => [
      d.key,
      normalizeText(d.pages.map((p) => p.text).join("\n")),
    ])
  );

  const { data: parasData } = await supabase.from("reg_paragraphs").select("id, doc_id, text");
  const paras = parasData || [];
  const byDoc = new Map<string, string[]>();
  for (const p of paras) {
    if (!byDoc.has(p.doc_id)) byDoc.set(p.doc_id, []);
    byDoc.get(p.doc_id)!.push(p.text);
  }

  const { data: docsData } = await supabase.from("reg_documents").select("id");
  const docs = docsData || [];
  const items: GroundingItem[] = docs.map((d: any) => {
    const texts = byDoc.get(d.id) || [];
    const pdfText = pdfTextByKey.get(d.id) || "";
    const realPdfAvailable = pdfText.length > 0;
    let grounded = 0;
    if (realPdfAvailable) {
      for (const t of texts) {
        const norm = normalizeText(t);
        if (norm && pdfText.includes(norm)) grounded++;
      }
    }
    const pct = texts.length > 0 ? Math.round((grounded / texts.length) * 1000) / 10 : 0;
    return {
      key: d.id,
      paragraphs: texts.length,
      groundedInRealPdf: grounded,
      groundingPct: pct,
      realPdfAvailable,
      realPdfTitle: auditByKey.get(d.id)?.actualRbiTitle || null,
      note: realPdfAvailable
        ? `${grounded}/${texts.length} synthetic paragraphs found verbatim in genuine RBI PDF text.`
        : "No genuine RBI PDF available (CDN bot-wall); grounding not computable. Synthetic demo text, do not cite as RBI.",
    };
  });

  const outDir = path.join(root, "data", "eval");
  if (!fs.existsSync(outDir)) fs.mkdirSync(outDir, { recursive: true });
  const outputPath = path.join(outDir, "pdf-grounding.json");
  fs.writeFileSync(
    outputPath,
    JSON.stringify({ groundedAt: now, items }, null, 2),
    "utf-8"
  );

  try {
    await appendAuditEntry({
      actorName: "PDF Grounding Engine (Source Verification)",
      actorRole: "Pipeline Worker",
      action: "PDF_GROUNDING_COMPUTED",
      entityType: "rbi_pdf_pages",
      entityId: "batch",
      details: {
        docsChecked: items.length,
        realPdfsAvailable: items.filter((i) => i.realPdfAvailable).length,
      },
    });
  } catch {}

  return { items, outputPath };
}

async function main() {
  const { items, outputPath } = await groundParagraphs();
  console.log(`[pdf:ground] -> ${outputPath}`);
  for (const i of items) {
    console.log(` - ${i.key}: ${i.groundedInRealPdf}/${i.paragraphs} grounded (${i.groundingPct}%)`);
  }
}

if (require.main === module) {
  main().catch((e) => {
    console.error("[pdf:ground] Fatal:", e);
    process.exit(1);
  });
}
