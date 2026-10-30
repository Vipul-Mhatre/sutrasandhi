import { NextResponse } from "next/server";
import { getSupabase } from "@/src/server/db/supabase";
import { appendAuditEntry } from "@/src/server/audit/chain";

export async function POST(request: Request) {
  const body = await request.json().catch(() => ({}));
  const policyId = body.policyId || "pol-credit-risk";
  const versionLabel = body.versionLabel || "v3.0";
  const approvedBy = body.approvedBy || "Priya Sharma (Chief Risk Officer)";
  const approverRole = body.approverRole || "Chief Risk Officer";

  const supabase = getSupabase();
  const timestamp = new Date().toISOString();

  // Find target policy version
  const { data: version, error } = await supabase
    .from("policy_versions")
    .select("*")
    .eq("policy_id", policyId)
    .eq("version_label", versionLabel)
    .maybeSingle();

  if (error || !version) {
    return NextResponse.json({ error: "Policy version not found" }, { status: 404 });
  }

  // Update status to approved (or draft/in_force based on schema check constraint)
  await supabase
    .from("policy_versions")
    .update({ status: "in_force" })
    .eq("id", version.id);

  // Append immutable audit log entry
  const auditResult = await appendAuditEntry({
    actorName: approvedBy,
    actorRole: approverRole,
    action: "POLICY_REDRAFT_APPROVED",
    entityType: "policy_version",
    entityId: version.id,
    details: {
      policyId,
      versionLabel,
      approvedBy,
      approvedAt: timestamp,
      governanceGate: "HITL_REDRAFT_SIGN_OFF",
    },
  });

  return NextResponse.json({
    success: true,
    policyId,
    versionLabel,
    approvedBy,
    approvedAt: timestamp,
    auditRecordId: auditResult.id,
    auditHash: auditResult.hash,
  });
}
