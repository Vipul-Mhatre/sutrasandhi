import crypto from "crypto";
import { getSupabase } from "../db/supabase";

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

export async function appendAuditEntry(input: AuditEntryInput): Promise<AuditRecord> {
  const supabase = getSupabase();
  const timestamp = input.timestamp || new Date().toISOString();

  // Fetch the latest entry to get prev_hash
  const { data: latest } = await supabase
    .from("audit_log")
    .select("hash")
    .order("id", { ascending: false })
    .limit(1)
    .maybeSingle();

  const prevHash = latest?.hash || GENESIS_HASH;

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

  const { data: inserted, error } = await supabase
    .from("audit_log")
    .insert({
      actor_name: input.actorName,
      actor_role: input.actorRole,
      action: input.action,
      entity_type: input.entityType,
      entity_id: input.entityId,
      details_json: input.details,
      timestamp,
      prev_hash: prevHash,
      hash,
    })
    .select("*")
    .single();

  if (error) {
    throw new Error(`Failed to append audit entry: ${error.message}`);
  }

  return {
    id: inserted.id,
    actor_name: inserted.actor_name,
    actor_role: inserted.actor_role,
    action: inserted.action,
    entity_type: inserted.entity_type,
    entity_id: inserted.entity_id,
    details_json: JSON.stringify(inserted.details_json),
    timestamp: inserted.timestamp,
    prev_hash: inserted.prev_hash,
    hash: inserted.hash,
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

export async function verifyChain(): Promise<VerificationResult> {
  const supabase = getSupabase();
  const { data: rows, error } = await supabase
    .from("audit_log")
    .select("*")
    .order("id", { ascending: true });

  if (error) {
    return { ok: false, totalRecords: 0, message: `Failed to fetch audit log: ${error.message}` };
  }

  if (!rows || rows.length === 0) {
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
    const details = typeof row.details_json === "string" ? JSON.parse(row.details_json) : row.details_json;
    const normTimestamp = new Date(row.timestamp).toISOString();
    const payloadToHash = {
      actor_name: row.actor_name,
      actor_role: row.actor_role,
      action: row.action,
      entity_type: row.entity_type,
      entity_id: row.entity_id,
      details,
      timestamp: normTimestamp,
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
