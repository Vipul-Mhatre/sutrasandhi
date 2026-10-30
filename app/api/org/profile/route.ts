import { NextResponse } from "next/server";
import { getSupabase } from "@/src/server/db/supabase";

export async function GET() {
  const supabase = getSupabase();
  const { data: profile, error } = await supabase
    .from("org_profiles")
    .select("*")
    .limit(1)
    .maybeSingle();

  if (error || !profile) {
    return NextResponse.json({ error: "Organization profile not found" }, { status: 404 });
  }

  const [productsRes, processesRes, policiesRes, modulesRes] = await Promise.all([
    supabase.from("products").select("*", { count: "exact", head: true }),
    supabase.from("processes").select("*", { count: "exact", head: true }),
    supabase.from("policies").select("*", { count: "exact", head: true }),
    supabase.from("modules").select("*", { count: "exact", head: true }),
  ]);

  return NextResponse.json({
    profile: {
      ...profile,
      loan_book_size_cr: profile.loan_book_size_cr,
      car_ratio: profile.car_ratio,
    },
    counts: {
      products: productsRes.count || 0,
      processes: processesRes.count || 0,
      policies: policiesRes.count || 0,
      modules: modulesRes.count || 0,
    },
  });
}
