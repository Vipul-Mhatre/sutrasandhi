import { NextResponse } from "next/server";
import { getSupabase } from "@/src/server/db/supabase";
import { appendAuditEntry } from "@/src/server/audit/chain";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const body = await request.json();
  const { status, actorName = "Compliance Officer", actorRole = "Compliance Officer" } = body;

  const validStatuses = ["verified", "flagged", "rejected", "confirmed"];
  if (!validStatuses.includes(status)) {
    return NextResponse.json({ error: "Invalid status" }, { status: 400 });
  }

  const supabase = getSupabase();
  const { error } = await supabase
    .from("reg_relations")
    .update({ status })
    .eq("id", id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  await appendAuditEntry({
    actorName,
    actorRole,
    action: "RELATION_STATUS_UPDATED",
    entityType: "reg_relations",
    entityId: id,
    details: { newStatus: status },
  });

  return NextResponse.json({ success: true, id, status });
}
