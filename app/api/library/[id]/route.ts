import { NextResponse } from "next/server";
import fs from "fs";
import path from "path";
import { getDb } from "@/src/server/db/connection";

function loadJsonFile(name: string): any | null {
  try {
    const p = path.join(process.cwd(), "data", "eval", name);
    if (!fs.existsSync(p)) return null;
    return JSON.parse(fs.readFileSync(p, "utf-8"));
  } catch {
    return null;
  }
}

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const db = getDb();

  const doc = db.prepare(`
    SELECT d.*, p.title as pillar_title, p.key as pillar_key
    FROM reg_documents d
    JOIN reg_pillars p ON d.pillar_id = p.id
    WHERE d.id = ? OR d.key = ?
  `).get(id, id) as any;

  if (!doc) {
    return NextResponse.json({ error: "Document not found" }, { status: 404 });
  }

  // Fetch chapters (cp1)
  const chapters = db.prepare(`
    SELECT * FROM reg_sections
    WHERE doc_id = ? AND level = 'cp1'
    ORDER BY ref_path ASC
  `).all(doc.id) as any[];

  for (const chap of chapters) {
    // Fetch sections (cp2)
    const sections = db.prepare(`
      SELECT * FROM reg_sections
      WHERE doc_id = ? AND parent_section_id = ? AND level = 'cp2'
      ORDER BY ref_path ASC
    `).all(doc.id, chap.id) as any[];

    for (const sec of sections) {
      // Fetch paragraphs
      sec.paragraphs = db.prepare(`
        SELECT * FROM reg_paragraphs
        WHERE section_id = ?
        ORDER BY page ASC, char_start ASC
      `).all(sec.id);
    }

    chap.sections = sections;
  }

  doc.chapters = chapters;

  // Honest source verification: does the RBI source_url actually match this
  // document, and is any paragraph grounded in genuine RBI PDF text?
  const sourceAudit = loadJsonFile("source-audit.json");
  const grounding = loadJsonFile("pdf-grounding.json");
  const auditItem = sourceAudit?.items?.find((i: any) => i.key === doc.id) || null;
  const groundItem = grounding?.items?.find((i: any) => i.key === doc.id) || null;
  doc.sourceVerification = auditItem
    ? {
        verified: !!auditItem.sourceVerified,
        actualRbiTitle: auditItem.actualRbiTitle,
        actualPdfUrl: auditItem.actualPdfUrl,
        manifestShaMatch: !!auditItem.shaMatch,
        groundedParagraphs: groundItem?.groundedInRealPdf ?? 0,
        groundingPct: groundItem?.groundingPct ?? 0,
        realPdfAvailable: !!groundItem?.realPdfAvailable,
      }
    : null;

  return NextResponse.json({ document: doc });
}

