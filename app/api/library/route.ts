import { NextResponse } from "next/server";
import { getDb } from "@/src/server/db/connection";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const q = searchParams.get("q");

  const db = getDb();

  // If query is present, do a search
  if (q) {
    const matched = db.prepare(`
      SELECT s.id, s.doc_id, s.ref_path, s.heading, s.summary_text, s.tfidf_terms_json,
             d.rbi_ref, d.title as doc_title
      FROM reg_sections s
      JOIN reg_documents d ON s.doc_id = d.id
      WHERE s.heading LIKE ? OR s.summary_text LIKE ? OR s.tfidf_terms_json LIKE ?
      LIMIT 10
    `).all(`%${q}%`, `%${q}%`, `%${q}%`);

    return NextResponse.json({ query: q, results: matched });
  }

  // Otherwise, return all pillars with their documents
  const pillars = db.prepare(`
    SELECT * FROM reg_pillars ORDER BY key ASC
  `).all() as any[];

  for (const pil of pillars) {
    const docs = db.prepare(`
      SELECT d.*,
             (SELECT COUNT(*) FROM reg_sections s WHERE s.doc_id = d.id AND s.level = 'cp1') as chapter_count,
             (SELECT COUNT(*) FROM reg_sections s WHERE s.doc_id = d.id AND s.level = 'cp2') as section_count,
             (SELECT COUNT(*) FROM reg_paragraphs p WHERE p.doc_id = d.id) as para_count
      FROM reg_documents d
      WHERE d.pillar_id = ?
      ORDER BY d.issued_date ASC
    `).all(pil.id);

    pil.documents = docs;
  }

  return NextResponse.json({ pillars });
}

