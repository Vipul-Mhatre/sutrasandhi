import { NextResponse } from "next/server";
import { getDb } from "@/src/server/db/connection";
import { DirectedAcyclicGraph } from "@/src/server/graph/dag";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: policyId } = await params;
  const db = getDb();

  const policy = db.prepare("SELECT * FROM policies WHERE id = ?").get(policyId) as any;
  if (!policy) {
    return NextResponse.json({ error: "Policy not found" }, { status: 404 });
  }

  const versions = db.prepare(`
    SELECT id, version_label, effective_date, status, redline_diff_summary
    FROM policy_versions
    WHERE policy_id = ?
    ORDER BY effective_date ASC, version_label ASC
  `).all(policyId) as any[];

  // Get all edges between versions of this policy
  const versionIds = versions.map((v) => v.id);
  let edges: any[] = [];
  if (versionIds.length > 0) {
    const placeholders = versionIds.map(() => "?").join(",");
    edges = db.prepare(`
      SELECT e.id, e.parent_version_id, e.child_version_id, e.edge_type,
             pv_p.version_label as parent_label,
             pv_c.version_label as child_label
      FROM policy_version_edges e
      JOIN policy_versions pv_p ON e.parent_version_id = pv_p.id
      JOIN policy_versions pv_c ON e.child_version_id = pv_c.id
      WHERE e.parent_version_id IN (${placeholders}) OR e.child_version_id IN (${placeholders})
    `).all(...versionIds, ...versionIds) as any[];
  }

  // Construct DAG to check topology, parents, ancestors, LCA
  const dag = new DirectedAcyclicGraph();
  for (const v of versions) {
    dag.addNode(v.version_label);
  }
  for (const e of edges) {
    try {
      dag.addEdge(e.parent_label, e.child_label);
    } catch {
      // Ignore cycle or duplicate
    }
  }

  const enrichedVersions = versions.map((v) => {
    const directParents = dag.directParents(v.version_label);
    const ancestors = dag.ancestors(v.version_label);
    const diffPair = directParents.length > 0 ? dag.directParentDiffPair(v.version_label) : null;

    // Get sections for this version
    const sections = db.prepare(`
      SELECT id, ref_path, heading, text_body, summary, level
      FROM policy_sections
      WHERE version_id = ?
      ORDER BY ref_path ASC
    `).all(v.id) as any[];

    return {
      ...v,
      directParents,
      ancestors,
      diffPair,
      sections,
    };
  });

  return NextResponse.json({
    policy,
    totalVersions: versions.length,
    totalEdges: edges.length,
    topoOrder: dag.topoOrder(),
    versions: enrichedVersions,
    edges: edges.map((e) => ({
      id: e.id,
      source: e.parent_version_id,
      target: e.child_version_id,
      sourceLabel: e.parent_label,
      targetLabel: e.child_label,
      edgeType: e.edge_type,
    })),
  });
}

