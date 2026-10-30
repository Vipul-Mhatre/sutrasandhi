import { NextResponse } from "next/server";
import { getSupabase } from "@/src/server/db/supabase";

export async function GET() {
  const supabase = getSupabase();

  const { data: policies, error: polErr } = await supabase
    .from("policies")
    .select("*, reg_pillars(title)")
    .order("code", { ascending: true });

  if (polErr) {
    return NextResponse.json({ error: polErr.message }, { status: 500 });
  }

  // Fetch policy_versions, bindings, and products
  const [versionsRes, bindingsRes, productsRes] = await Promise.all([
    supabase
      .from("policy_versions")
      .select("id, policy_id, version_label, effective_date, status, redline_diff_summary")
      .order("effective_date", { ascending: true })
      .order("version_label", { ascending: true }),
    supabase.from("bindings").select("*"),
    supabase.from("products").select("id, code, name, is_negative_control"),
  ]);

  const allVersions = versionsRes.data || [];
  const bindings = bindingsRes.data || [];
  const productsMap = new Map((productsRes.data || []).map((p) => [p.id, p]));

  const detailedPolicies = (policies || []).map((pol: any) => {
    const versions = allVersions.filter((v: any) => v.policy_id === pol.id);
    const polBindings = bindings.filter((b: any) => b.policy_id === pol.id);

    const boundProducts = Array.from(
      new Set(polBindings.map((b: any) => b.product_id).filter(Boolean))
    ).map((id) => productsMap.get(id as string)).filter(Boolean);

    return {
      id: pol.id,
      code: pol.code,
      title: pol.title,
      pillarId: pol.pillar_id,
      pillarTitle: pol.reg_pillars?.title || null,
      description: pol.description,
      provenance: pol.provenance,
      versions,
      latestVersion: versions[versions.length - 1] || null,
      boundProducts,
    };
  });

  return NextResponse.json({
    totalPolicies: detailedPolicies.length,
    policies: detailedPolicies,
  });
}
