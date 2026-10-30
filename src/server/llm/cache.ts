import crypto from "crypto";
import { getSupabase } from "../db/supabase";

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

export async function getCachedOutput(cacheKey: string): Promise<CacheEntry | null> {
  const supabase = getSupabase();
  const { data: row } = await supabase
    .from("llm_cache")
    .select("cache_key, stage, prompt_version, model, input_hash, output_json, tokens_input, tokens_output, latency_ms, created_at")
    .eq("cache_key", cacheKey)
    .maybeSingle();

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

export async function setCachedOutput(entry: {
  cacheKey: string;
  stage: string;
  promptVersion: string;
  model: string;
  inputHash: string;
  outputJson: string;
  tokensInput: number;
  tokensOutput: number;
  latencyMs: number;
}): Promise<void> {
  const supabase = getSupabase();
  await supabase.from("llm_cache").upsert({
    cache_key: entry.cacheKey,
    stage: entry.stage,
    prompt_version: entry.promptVersion,
    model: entry.model,
    input_hash: entry.inputHash,
    output_json: entry.outputJson,
    tokens_input: entry.tokensInput,
    tokens_output: entry.tokensOutput,
    latency_ms: entry.latencyMs,
    created_at: new Date().toISOString(),
  }, { onConflict: "cache_key" });
}
