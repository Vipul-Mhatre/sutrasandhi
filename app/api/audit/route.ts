import { NextResponse } from "next/server";
import { getDb } from "@/src/server/db/connection";
import { verifyChain } from "@/src/server/audit/chain";

export async function GET() {
  const db = getDb();

  const entries = db.prepare(`
    SELECT * FROM audit_log ORDER BY id DESC LIMIT 50
  `).all() as any[];

  const verification = verifyChain();

  const formatted = entries.map((r) => ({
    id: r.id,
    actorName: r.actor_name,
    actorRole: r.actor_role,
    action: r.action,
    entityType: r.entity_type,
    entityId: r.entity_id,
    details: JSON.parse(r.details_json || "{}"),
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

