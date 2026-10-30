import { NextResponse } from "next/server";
import { restoreSnapshot } from "@/src/server/db/snapshot";
import { appendAuditEntry } from "@/src/server/audit/chain";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { snapshotId } = body;

    if (!snapshotId) {
      return NextResponse.json({ error: "snapshotId is required" }, { status: 400 });
    }

    await restoreSnapshot(snapshotId);

    await appendAuditEntry({
      actorName: "Admin User",
      actorRole: "Admin",
      action: "SNAPSHOT_RESTORED",
      entityType: "db_snapshots",
      entityId: snapshotId,
      details: { restoredAt: new Date().toISOString() },
    });

    return NextResponse.json({ success: true, restoredSnapshotId: snapshotId });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
