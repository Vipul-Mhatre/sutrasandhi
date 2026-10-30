import { NextResponse } from "next/server";
import { getSupabase } from "@/src/server/db/supabase";
import { DirectedAcyclicGraph } from "@/src/server/graph/dag";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: policyId } = await params;
  const supabase = getSupabase();

  const { data: policy, error: polErr } = await supabase
    .from("policies")
    .select("*")
    .eq("id", policyId)
    .maybeSingle();

  if (polErr || !policy) {
    return NextResponse.json({ error: "Policy not found" }, { status: 404 });
  }

  const { data: versionsData } = await supabase
    .from("policy_versions")
    .select("id, version_label, effective_date, status, redline_diff_summary")
    .eq("policy_id", policyId)
    .order("effective_date", { ascending: true })
    .order("version_label", { ascending: true });

  const versions = versionsData || [];
  const versionIds = versions.map((v: any) => v.id);

  let edges: any[] = [];
  let allSections: any[] = [];

  if (versionIds.length > 0) {
    const [edgesRes, sectionsRes] = await Promise.all([
      supabase
        .from("policy_version_edges")
        .select(`
          id, parent_version_id, child_version_id, edge_type,
          parent:policy_versions!parent_version_id(version_label),
          child:policy_versions!child_version_id(version_label)
        `)
        .or(`parent_version_id.in.(${versionIds.join(",")}),child_version_id.in.(${versionIds.join(",")})`),
      supabase
        .from("policy_sections")
        .select("id, version_id, ref_path, heading, text_body, summary, level")
        .in("version_id", versionIds)
        .order("ref_path", { ascending: true }),
    ]);

    edges = (edgesRes.data || []).map((e: any) => ({
      id: e.id,
      parent_version_id: e.parent_version_id,
      child_version_id: e.child_version_id,
      edge_type: e.edge_type,
      parent_label: e.parent?.version_label,
      child_label: e.child?.version_label,
    }));

    allSections = sectionsRes.data || [];
  }

  // Construct DAG to check topology, parents, ancestors, LCA
  const dag = new DirectedAcyclicGraph();
  for (const v of versions) {
    dag.addNode(v.version_label);
  }
  for (const e of edges) {
    try {
      if (e.parent_label && e.child_label) {
        dag.addEdge(e.parent_label, e.child_label);
      }
    } catch {
      // Ignore cycle or duplicate
    }
  }

  const enrichedVersions = versions.map((v: any) => {
    const directParents = dag.directParents(v.version_label);
    const ancestors = dag.ancestors(v.version_label);
    const diffPair = directParents.length > 0 ? dag.directParentDiffPair(v.version_label) : null;
    const sections = allSections.filter((s: any) => s.version_id === v.id);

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
