import { NextResponse } from "next/server";
import { getSupabase } from "@/src/server/db/supabase";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const asOf = searchParams.get("asOf") || "2027-04-01";
  const filterQuery = searchParams.get("q") || "";

  const supabase = getSupabase();

  let query = supabase
    .from("obligations")
    .select(`
      *,
      reg_documents!inner ( rbi_ref, title ),
      reg_sections ( ref_path, heading )
    `)
    .order("doc_id", { ascending: false })
    .order("id", { ascending: true });

  if (filterQuery) {
    query = query.or(
      `obligation_key.ilike.%${filterQuery}%,requirement_summary.ilike.%${filterQuery}%,applies_to.ilike.%${filterQuery}%`
    );
  }

  const { data: rows, error } = await query;

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const obligations = (rows || []).map((r: any) => {
    let status = "in_force";
    if (r.repealed_on && asOf >= r.repealed_on) {
      status = "repealed";
    } else if (r.effective_from && asOf < r.effective_from) {
      status = "not_yet_effective";
    }

    const params = typeof r.parameters_json === "string" ? JSON.parse(r.parameters_json || "[]") : (r.parameters_json || []);

    return {
      id: r.id,
      docId: r.doc_id,
      obligationKey: r.obligation_key,
      modality: r.modality,
      subjectRole: r.subject_role,
      requirementSummary: r.requirement_summary,
      parameters: params,
      appliesTo: r.applies_to,
      effectiveFrom: r.effective_from,
      repealedOn: r.repealed_on,
      quotedSpan: r.quoted_span,
      isVerified: Boolean(r.is_verified),
      status,
      documentRef: r.reg_documents?.rbi_ref,
      documentTitle: r.reg_documents?.title,
      sectionRef: r.reg_sections?.ref_path || null,
      sectionHeading: r.reg_sections?.heading || null,
    };
  });

  return NextResponse.json({
    asOfDate: asOf,
    totalCount: obligations.length,
    obligations,
  });
}
