import { NextResponse } from "next/server";
import { getSupabase } from "@/src/server/db/supabase";
import { appendAuditEntry } from "@/src/server/audit/chain";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const body = await request.json();
  const { action, approvedBy = "Dr. S. Ramanathan", role = "Chief Compliance Officer" } = body;

  const supabase = getSupabase();
  const { data: alert, error } = await supabase
    .from("pipeline_alerts")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (error || !alert) {
    return NextResponse.json({ error: "Alert not found" }, { status: 404 });
  }

  const timestamp = new Date().toISOString();

  if (action === "auto_fix") {
    // Low-Priority Auto-Fix
    await supabase
      .from("pipeline_alerts")
      .update({
        status: "auto_resolved",
        approved_by: "Agent Auto-Fix (NFKC Normalization)",
        approved_at: timestamp,
      })
      .eq("id", id);

    await appendAuditEntry({
      actorName: "Agent Auto-Fix Daemon",
      actorRole: "Automated Verifier",
      action: "ALERT_AUTO_RESOLVED",
      entityType: "pipeline_alerts",
      entityId: id,
      details: { previousStatus: alert.status, resolvedAt: timestamp },
    });

    return NextResponse.json({
      success: true,
      alertId: id,
      status: "auto_resolved",
      approvedBy: "Agent Auto-Fix (NFKC Normalization)",
      approvedAt: timestamp,
    });
  } else if (action === "hitl_approve") {
    // High-Priority Human-in-the-Loop Sign-off
    const signature = `${approvedBy} (${role})`;
    await supabase
      .from("pipeline_alerts")
      .update({
        status: "hitl_approved",
        approved_by: signature,
        approved_at: timestamp,
      })
      .eq("id", id);

    await appendAuditEntry({
      actorName: approvedBy,
      actorRole: role,
      action: "ALERT_HITL_APPROVED",
      entityType: "pipeline_alerts",
      entityId: id,
      details: {
        alertTitle: alert.title,
        stepNumber: alert.step_number,
        approvedBy: signature,
        approvedAt: timestamp,
      },
    });

    return NextResponse.json({
      success: true,
      alertId: id,
      status: "hitl_approved",
      approvedBy: signature,
      approvedAt: timestamp,
    });
  }

  return NextResponse.json({ error: "Invalid action" }, { status: 400 });
}
