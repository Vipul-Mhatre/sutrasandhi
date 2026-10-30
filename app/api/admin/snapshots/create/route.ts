import { NextResponse } from "next/server";
import { createSnapshot } from "@/src/server/db/snapshot";
import { appendAuditEntry } from "@/src/server/audit/chain";

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => ({}));
    const label = body.label || "manual_user_snapshot";

    const snapshot = await createSnapshot(label, "admin_user");

    await appendAuditEntry({
      actorName: "Admin User",
      actorRole: "Admin",
      action: "SNAPSHOT_CREATED",
      entityType: "db_snapshots",
      entityId: snapshot.id,
      details: { label, sha256: snapshot.sha256 },
    });

    return NextResponse.json({ success: true, snapshot });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
