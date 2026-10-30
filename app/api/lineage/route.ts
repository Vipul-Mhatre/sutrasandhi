import { NextResponse } from "next/server";
import { getSupabase } from "@/src/server/db/supabase";
import { evaluateStatusInMemory } from "@/src/server/asof/resolver";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const asOf = searchParams.get("asOf") || "2027-04-01";

  const supabase = getSupabase();

  // Fetch all documents and relations in parallel
  const [docsRes, relsRes] = await Promise.all([
    supabase.from("reg_documents").select("*").order("issued_date", { ascending: true }),
    supabase
      .from("reg_relations")
      .select("*, reg_documents!src_doc_id(rbi_ref, effective_date), target:reg_documents!target_doc_id(rbi_ref)")
      .not("target_doc_id", "is", null),
  ]);

  if (docsRes.error) {
    return NextResponse.json({ error: docsRes.error.message }, { status: 500 });
  }

  const docs = docsRes.data || [];
  const rels = relsRes.data || [];

  const nodes = docs.map((doc: any) => {
    const incomingRels = rels
      .filter((r: any) => r.target_doc_id === doc.id && ["repeals", "replaces"].includes(r.rel_type))
      .map((r: any) => ({
        id: r.id,
        rel_type: r.rel_type,
        src_doc_id: r.src_doc_id,
        effective_date: r.effective_date,
        doc_effective_date: r.reg_documents?.effective_date,
        evidence_span: r.evidence_span,
      }));

    let evalStatus = "in_force";
    try {
      evalStatus = evaluateStatusInMemory(doc, incomingRels, asOf).status;
    } catch {
      evalStatus = "in_force";
    }

    return {
      id: doc.id,
      label: `${doc.title.slice(0, 32)}…\n(${doc.rbi_ref})`,
      rbiRef: doc.rbi_ref,
      effectiveDate: doc.effective_date,
      status: evalStatus,
      kind: doc.kind,
      versionLabel: doc.version_label,
    };
  });

  const edges = rels.map((r: any) => ({
    id: r.id,
    source: r.src_doc_id,
    target: r.target_doc_id,
    label: r.rel_type,
    effectiveDate: r.effective_date,
    evidenceSpan: r.evidence_span,
    savingsClauseSpan: r.savings_clause_span,
    verified: r.status === "verified" || r.status === "confirmed",
  }));

  return NextResponse.json({
    asOfDate: asOf,
    totalNodes: nodes.length,
    totalEdges: edges.length,
    nodes,
    edges,
  });
}
