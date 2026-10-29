import { NextResponse } from "next/server";
import { getDb } from "@/src/server/db/connection";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const asOf = searchParams.get("asOf") || "2027-04-01";
  const filterQuery = searchParams.get("q") || "";

  const db = getDb();

  let query = `
    SELECT o.*,
           d.rbi_ref, d.title as doc_title,
           s.ref_path as section_ref, s.heading as section_heading
    FROM obligations o
    JOIN reg_documents d ON o.doc_id = d.id
    LEFT JOIN reg_sections s ON o.section_id = s.id
  `;

  const params: any[] = [];
  if (filterQuery) {
    query += ` WHERE o.obligation_key LIKE ? OR o.requirement_summary LIKE ? OR o.applies_to LIKE ?`;
    params.push(`%${filterQuery}%`, `%${filterQuery}%`, `%${filterQuery}%`);
  }

  query += ` ORDER BY o.doc_id DESC, o.id ASC`;

  const rows = db.prepare(query).all(...params) as any[];

  const obligations = rows.map((r) => {
    let status = "in_force";
    if (r.repealed_on && asOf >= r.repealed_on) {
      status = "repealed";
    } else if (r.effective_from && asOf < r.effective_from) {
      status = "not_yet_effective";
    }

    return {
      id: r.id,
      docId: r.doc_id,
      obligationKey: r.obligation_key,
      modality: r.modality,
      subjectRole: r.subject_role,
      requirementSummary: r.requirement_summary,
      parameters: r.parameters_json ? JSON.parse(r.parameters_json) : [],
      appliesTo: r.applies_to,
      effectiveFrom: r.effective_from,
      repealedOn: r.repealed_on,
      quotedSpan: r.quoted_span,
      isVerified: Boolean(r.is_verified),
      statusOnAsOf: status,
      rbiRef: r.rbi_ref,
      docTitle: r.doc_title,
      sectionRef: r.section_ref,
      sectionHeading: r.section_heading,
    };
  });

  return NextResponse.json({
    asOfDate: asOf,
    totalCount: obligations.length,
    obligations,
  });
}

