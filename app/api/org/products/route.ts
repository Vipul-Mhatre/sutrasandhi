import { NextResponse } from "next/server";
import { getSupabase } from "@/src/server/db/supabase";

export async function GET() {
  const supabase = getSupabase();

  const { data: products, error: prodErr } = await supabase
    .from("products")
    .select("*")
    .order("is_negative_control", { ascending: true })
    .order("exposure_book_cr", { ascending: false });

  if (prodErr) {
    return NextResponse.json({ error: prodErr.message }, { status: 500 });
  }

  // Fetch bindings, policies, processes, modules in parallel (safely ignoring if bindings table not yet created)
  const [bindingsRes, policiesRes, processesRes, modulesRes, pillarsRes] = await Promise.all([
    supabase.from("bindings").select("*"),
    supabase.from("policies").select("id, code, title, pillar_id"),
    supabase.from("processes").select("id, code, name, owner_role, frequency"),
    supabase.from("modules").select("id, name, category, description"),
    supabase.from("reg_pillars").select("id, key, title"),
  ]);

  const bindings = bindingsRes.data || [];
  const policiesMap = new Map((policiesRes.data || []).map((p) => [p.id, p]));
  const processesMap = new Map((processesRes.data || []).map((p) => [p.id, p]));
  const modulesMap = new Map((modulesRes.data || []).map((m) => [m.id, m]));
  const pillarsMap = new Map((pillarsRes.data || []).map((pl) => [pl.id, pl]));

  const detailedProducts = (products || []).map((prod) => {
    const prodBindings = bindings.filter((b: any) => b.product_id === prod.id);

    const firstPillarId = prodBindings.find((b: any) => b.pillar_id)?.pillar_id;
    const pillar = firstPillarId ? pillarsMap.get(firstPillarId) : null;

    const policies = Array.from(
      new Set(prodBindings.map((b: any) => b.policy_id).filter(Boolean))
    ).map((id) => policiesMap.get(id as string)).filter(Boolean);

    const processes = Array.from(
      new Set(prodBindings.map((b: any) => b.process_id).filter(Boolean))
    ).map((id) => processesMap.get(id as string)).filter(Boolean);

    const modules = Array.from(
      new Set(prodBindings.map((b: any) => b.module_id).filter(Boolean))
    ).map((id) => modulesMap.get(id as string)).filter(Boolean);

    return {
      ...prod,
      pillar_key: pillar?.key || null,
      pillar_title: pillar?.title || null,
      isNegativeControl: Boolean(prod.is_negative_control),
      exposureBookCr: prod.exposure_book_cr,
      policies,
      processes,
      modules,
    };
  });

  return NextResponse.json({
    totalProducts: detailedProducts.length,
    products: detailedProducts,
  });
}
