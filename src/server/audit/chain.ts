import crypto from "crypto";
import { getDb } from "../db/connection";

export interface AuditEntryInput {
  actorName: string;
  actorRole: string;
  action: string;
  entityType: string;
  entityId: string;
  details: Record<string, any>;
  timestamp?: string;
}

export interface AuditRecord {
  id: number;
  actor_name: string;
  actor_role: string;
  action: string;
  entity_type: string;
  entity_id: string;
  details_json: string;
  timestamp: string;
  prev_hash: string;
  hash: string;
}

export function canonicalJson(obj: any): string {
  if (obj === null || typeof obj !== "object") {
    return JSON.stringify(obj);
  }
  if (Array.isArray(obj)) {
    return "[" + obj.map(canonicalJson).join(",") + "]";
  }
  const keys = Object.keys(obj).sort();
  return (
    "{" +
    keys.map((k) => JSON.stringify(k) + ":" + canonicalJson(obj[k])).join(",") +
    "}"
  );
}

export function computeAuditHash(prevHash: string, entryPayload: Record<string, any>): string {
  const content = prevHash + canonicalJson(entryPayload);
  return crypto.createHash("sha256").update(content).digest("hex");
}

export const GENESIS_HASH = "0".repeat(64);

export function appendAuditEntry(input: AuditEntryInput): AuditRecord {
  const db = getDb();
  const timestamp = input.timestamp || new Date().toISOString();

  // Fetch the latest entry to get prev_hash
  const latest = db.prepare("SELECT hash FROM audit_log ORDER BY id DESC LIMIT 1").get() as { hash: string } | undefined;
  const prevHash = latest ? latest.hash : GENESIS_HASH;

  const payloadToHash = {
    actor_name: input.actorName,
    actor_role: input.actorRole,
    action: input.action,
    entity_type: input.entityType,
    entity_id: input.entityId,
    details: input.details,
    timestamp,
  };

  const hash = computeAuditHash(prevHash, payloadToHash);

  const stmt = db.prepare(`
    INSERT INTO audit_log (actor_name, actor_role, action, entity_type, entity_id, details_json, timestamp, prev_hash, hash)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const info = stmt.run(
    input.actorName,
    input.actorRole,
    input.action,
    input.entityType,
    input.entityId,
    JSON.stringify(input.details),
    timestamp,
    prevHash,
    hash
  );

  return {
    id: Number(info.lastInsertRowid),
    actor_name: input.actorName,
    actor_role: input.actorRole,
    action: input.action,
    entity_type: input.entityType,
    entity_id: input.entityId,
    details_json: JSON.stringify(input.details),
    timestamp,
    prev_hash: prevHash,
    hash,
  };
}

export interface VerificationResult {
  ok: boolean;
  totalRecords: number;
  brokenIndex?: number;
  brokenId?: number;
  expectedHash?: string;
  actualHash?: string;
  message: string;
}

export function verifyChain(): VerificationResult {
  const db = getDb();
  const rows = db.prepare("SELECT * FROM audit_log ORDER BY id ASC").all() as AuditRecord[];

  if (rows.length === 0) {
    return { ok: true, totalRecords: 0, message: "Chain is empty (valid)." };
  }

  let expectedPrevHash = GENESIS_HASH;

  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];

    // Check prev_hash link
    if (row.prev_hash !== expectedPrevHash) {
      return {
        ok: false,
        totalRecords: rows.length,
        brokenIndex: i,
        brokenId: row.id,
        expectedHash: expectedPrevHash,
        actualHash: row.prev_hash,
        message: `Previous hash mismatch at row ${row.id}`,
      };
    }

    // Recompute current hash
    const details = JSON.parse(row.details_json);
    const payloadToHash = {
      actor_name: row.actor_name,
      actor_role: row.actor_role,
      action: row.action,
      entity_type: row.entity_type,
      entity_id: row.entity_id,
      details,
      timestamp: row.timestamp,
    };

    const recomputed = computeAuditHash(row.prev_hash, payloadToHash);
    if (recomputed !== row.hash) {
      return {
        ok: false,
        totalRecords: rows.length,
        brokenIndex: i,
        brokenId: row.id,
        expectedHash: recomputed,
        actualHash: row.hash,
        message: `Tampered content at row ${row.id}; recomputed hash does not match stored hash.`,
      };
    }

    expectedPrevHash = row.hash;
  }

  return {
    ok: true,
    totalRecords: rows.length,
    message: `All ${rows.length} audit records verified with cryptographic integrity.`,
  };
}

