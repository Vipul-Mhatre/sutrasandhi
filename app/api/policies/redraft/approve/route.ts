import { NextResponse } from "next/server";
import { getDb } from "@/src/server/db/connection";
import { appendAuditEntry } from "@/src/server/audit/chain";

export async function POST(request: Request) {
  const body = await request.json().catch(() => ({}));
  const policyId = body.policyId || "pol-credit-risk";
  const versionLabel = body.versionLabel || "v3.0";
  const approvedBy = body.approvedBy || "Priya Sharma (Chief Risk Officer)";
  const approverRole = body.approverRole || "Chief Risk Officer";

  const db = getDb();
  const timestamp = new Date().toISOString();

  // Find target policy version
  const version = db.prepare(`
    SELECT * FROM policy_versions WHERE policy_id = ? AND version_label = ?
  `).get(policyId, versionLabel) as any;

  if (!version) {
    return NextResponse.json({ error: "Policy version not found" }, { status: 404 });
  }

  // Update status to approved
  db.prepare(`
    UPDATE policy_versions
    SET status = 'approved'
    WHERE id = ?
  `).run(version.id);

  // Append immutable audit log entry
  const auditResult = appendAuditEntry({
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
    status: "approved",
    approvedBy,
    approvedAt: timestamp,
    auditEntryId: auditResult.id,
    auditHash: auditResult.entryHash,
  });
}
