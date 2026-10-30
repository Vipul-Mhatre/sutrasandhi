import { NextResponse } from "next/server";
import { getDb } from "@/src/server/db/connection";
import { appendAuditEntry } from "@/src/server/audit/chain";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: linkId } = await params;
  const body = await request.json().catch(() => ({}));
  const confirmedBy = body.confirmedBy || "Meera Nair (Head of Regulatory Compliance)";

  const db = getDb();
  const link = db.prepare("SELECT * FROM impact_links WHERE id = ?").get(linkId) as any;

  if (!link) {
    return NextResponse.json({ error: "Impact link not found" }, { status: 404 });
  }

  const timestamp = new Date().toISOString();
  db.prepare(`
    UPDATE impact_links
    SET is_confirmed = 1, confirmed_by = ?, confirmed_at = ?
    WHERE id = ?
  `).run(confirmedBy, timestamp, linkId);

  appendAuditEntry({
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

