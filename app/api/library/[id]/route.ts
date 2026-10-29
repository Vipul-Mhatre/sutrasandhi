import { NextResponse } from "next/server";
import { getDb } from "@/src/server/db/connection";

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

  return NextResponse.json({ document: doc });
}

