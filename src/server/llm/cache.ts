import crypto from "crypto";
import { getDb } from "../db/connection";

export interface CacheEntry {
  cacheKey: string;
  stage: string;
  promptVersion: string;
  model: string;
  inputHash: string;
  outputJson: string;
  tokensInput: number;
  tokensOutput: number;
  latencyMs: number;
  createdAt: string;
}

export function computeCacheKey(params: {
  stage: string;
  promptVersion: string;
  model: string;
  system: string;
  user: string;
}): { cacheKey: string; inputHash: string } {
  const content = `${params.stage}|${params.promptVersion}|${params.model}|${params.system}|${params.user}`;
  const inputHash = crypto.createHash("sha256").update(params.user).digest("hex");
  const cacheKey = crypto.createHash("sha256").update(content).digest("hex");
  return { cacheKey, inputHash };
}

export function getCachedOutput(cacheKey: string): CacheEntry | null {
  const db = getDb();
  const row = db.prepare(`
    SELECT cache_key, stage, prompt_version, model, input_hash, output_json, tokens_input, tokens_output, latency_ms, created_at
    FROM llm_cache
    WHERE cache_key = ?
  `).get(cacheKey) as any;

  if (!row) return null;

  return {
    cacheKey: row.cache_key,
    stage: row.stage,
    promptVersion: row.prompt_version,
    model: row.model,
    inputHash: row.input_hash,
    outputJson: row.output_json,
    tokensInput: row.tokens_input,
    tokensOutput: row.tokens_output,
    latencyMs: row.latency_ms,
    createdAt: row.created_at,
  };
}

export function setCachedOutput(entry: {
  cacheKey: string;
  stage: string;
  promptVersion: string;
  model: string;
  inputHash: string;
  outputJson: string;
  tokensInput: number;
  tokensOutput: number;
  latencyMs: number;
}): void {
  const db = getDb();
  db.prepare(`
    INSERT OR REPLACE INTO llm_cache
    (cache_key, stage, prompt_version, model, input_hash, output_json, tokens_input, tokens_output, latency_ms, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    entry.cacheKey,
    entry.stage,
    entry.promptVersion,
    entry.model,
    entry.inputHash,
    entry.outputJson,
    entry.tokensInput,
    entry.tokensOutput,
    entry.latencyMs,
    new Date().toISOString()
  );
}

