import { NextResponse } from "next/server";
import { getSupabase } from "@/src/server/db/supabase";
import { verifyChain } from "@/src/server/audit/chain";

export async function GET() {
  const supabase = getSupabase();

  const [entriesRes, verification] = await Promise.all([
    supabase.from("audit_log").select("*").order("id", { ascending: false }).limit(50),
    verifyChain(),
  ]);

  if (entriesRes.error) {
    return NextResponse.json({ error: entriesRes.error.message }, { status: 500 });
  }

  const entries = entriesRes.data || [];

  const formatted = entries.map((r: any) => ({
    id: r.id,
    actorName: r.actor_name,
    actorRole: r.actor_role,
    action: r.action,
    entityType: r.entity_type,
    entityId: r.entity_id,
    details: typeof r.details_json === "string" ? JSON.parse(r.details_json || "{}") : r.details_json,
    timestamp: r.timestamp,
    prevHash: r.prev_hash,
    hash: r.hash,
  }));

  return NextResponse.json({
    totalCount: formatted.length,
    verification,
    entries: formatted,
  });
}
