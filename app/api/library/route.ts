import { NextResponse } from "next/server";
import { getSupabase } from "@/src/server/db/supabase";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const q = searchParams.get("q");

  const supabase = getSupabase();

  // If query is present, do a search
  if (q) {
    const { data: matched, error } = await supabase
      .from("reg_sections")
      .select(`
        id, doc_id, ref_path, heading, summary_text, tfidf_terms_json,
        reg_documents!inner ( rbi_ref, title )
      `)
      .or(`heading.ilike.%${q}%,summary_text.ilike.%${q}%`)
      .limit(10);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    const formatted = (matched || []).map((s: any) => ({
      id: s.id,
      doc_id: s.doc_id,
      ref_path: s.ref_path,
      heading: s.heading,
      summary_text: s.summary_text,
      tfidf_terms_json: s.tfidf_terms_json,
      rbi_ref: s.reg_documents?.rbi_ref,
      doc_title: s.reg_documents?.title,
    }));

    return NextResponse.json({ query: q, results: formatted });
  }

  // Otherwise, return all pillars with their documents
  const [pillarsRes, docsRes, sectionsRes, parasRes] = await Promise.all([
    supabase.from("reg_pillars").select("*").order("key", { ascending: true }),
    supabase.from("reg_documents").select("*").order("issued_date", { ascending: true }),
    supabase.from("reg_sections").select("id, doc_id, level"),
    supabase.from("reg_paragraphs").select("id, doc_id"),
  ]);

  if (pillarsRes.error) {
    return NextResponse.json({ error: pillarsRes.error.message }, { status: 500 });
  }

  const pillars = pillarsRes.data || [];
  const allDocs = docsRes.data || [];
  const allSections = sectionsRes.data || [];
  const allParas = parasRes.data || [];

  for (const pil of pillars) {
    const docs = allDocs
      .filter((d: any) => d.pillar_id === pil.id)
      .map((d: any) => {
        const docSections = allSections.filter((s: any) => s.doc_id === d.id);
        const chapter_count = docSections.filter((s: any) => s.level === "cp1").length;
        const section_count = docSections.filter((s: any) => s.level === "cp2").length;
        const para_count = allParas.filter((p: any) => p.doc_id === d.id).length;

        return {
          ...d,
          chapter_count,
          section_count,
          para_count,
        };
      });

    pil.documents = docs;
  }

  return NextResponse.json({ pillars });
}
