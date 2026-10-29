import { NextResponse } from "next/server";
import { getDb } from "@/src/server/db/connection";
import { statusOn } from "@/src/server/asof/resolver";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const asOf = searchParams.get("asOf") || "2027-04-01";

  const db = getDb();

  // Fetch all documents as nodes
  const docs = db.prepare(`SELECT * FROM reg_documents ORDER BY issued_date ASC`).all() as any[];

  const nodes = docs.map((doc) => {
    let evalStatus = "in_force";
    try {
      evalStatus = statusOn(doc.id, asOf).status;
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

  // Fetch all relations as edges
  const rels = db.prepare(`
    SELECT r.*,
           src.rbi_ref as src_ref,
           tgt.rbi_ref as tgt_ref
    FROM reg_relations r
    JOIN reg_documents src ON r.src_doc_id = src.id
    LEFT JOIN reg_documents tgt ON r.target_doc_id = tgt.id
    WHERE r.target_doc_id IS NOT NULL
  `).all() as any[];

  const edges = rels.map((r) => ({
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

