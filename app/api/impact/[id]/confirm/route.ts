import { NextResponse } from "next/server";
import { getSupabase } from "@/src/server/db/supabase";
import { appendAuditEntry } from "@/src/server/audit/chain";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: linkId } = await params;
  const body = await request.json().catch(() => ({}));
  const confirmedBy = body.confirmedBy || "Meera Nair (Head of Regulatory Compliance)";

  const supabase = getSupabase();
  const { data: link, error } = await supabase
    .from("impact_links")
    .select("*")
    .eq("id", linkId)
    .maybeSingle();

  if (error || !link) {
    return NextResponse.json({ error: "Impact link not found" }, { status: 404 });
  }

  const timestamp = new Date().toISOString();
  await supabase
    .from("impact_links")
    .update({ is_confirmed: 1, confirmed_by: confirmedBy, confirmed_at: timestamp })
    .eq("id", linkId);

  await appendAuditEntry({
    actorName: confirmedBy,
    actorRole: "Compliance Officer",
    action: "IMPACT_LINK_CONFIRMED",
    entityType: "impact_links",
    entityId: linkId,
    details: {
      layer: link.layer,
      targetId: link.target_id,
      relation: link.relation,
      confirmedAt: timestamp,
    },
  });

  return NextResponse.json({
    success: true,
    linkId,
    isConfirmed: true,
    confirmedBy,
    confirmedAt: timestamp,
  });
}
