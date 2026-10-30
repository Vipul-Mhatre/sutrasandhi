import { NextResponse } from "next/server";
import fs from "fs";
import path from "path";
import { getSupabase } from "@/src/server/db/supabase";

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
  const supabase = getSupabase();

  const { data: doc, error: docErr } = await supabase
    .from("reg_documents")
    .select("*, reg_pillars(title, key)")
    .or(`id.eq.${id},key.eq.${id}`)
    .maybeSingle();

  if (docErr || !doc) {
    return NextResponse.json({ error: "Document not found" }, { status: 404 });
  }

  // Format pillar info
  doc.pillar_title = doc.reg_pillars?.title;
  doc.pillar_key = doc.reg_pillars?.key;

  // Fetch all sections and paragraphs for this doc in parallel
  const [sectionsRes, parasRes] = await Promise.all([
    supabase
      .from("reg_sections")
      .select("*")
      .eq("doc_id", doc.id)
      .order("ref_path", { ascending: true }),
    supabase
      .from("reg_paragraphs")
      .select("*")
      .eq("doc_id", doc.id)
      .order("page", { ascending: true })
      .order("char_start", { ascending: true }),
  ]);

  const allSections = sectionsRes.data || [];
  const allParas = parasRes.data || [];

  const chapters = allSections.filter((s: any) => s.level === "cp1");

  for (const chap of chapters) {
    const sections = allSections.filter(
      (s: any) => s.level === "cp2" && s.parent_section_id === chap.id
    );

    for (const sec of sections) {
      sec.paragraphs = allParas.filter((p: any) => p.section_id === sec.id);
    }

    chap.sections = sections;
  }

  doc.chapters = chapters;

  // Honest source verification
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
