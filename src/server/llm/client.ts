import { z } from "zod";
import { computeCacheKey, getCachedOutput, setCachedOutput } from "./cache";

export class CacheMissError extends Error {
  public cacheKey: string;
  public stage: string;

  constructor(cacheKey: string, stage: string) {
    super(`[CacheMiss] No cached entry found for stage '${stage}' with key '${cacheKey}'. (LLM_MODE=replay)`);
    this.name = "CacheMissError";
    this.cacheKey = cacheKey;
    this.stage = stage;
  }
}

export interface LLMRequestOptions<T> {
  stage: string;
  promptVersion: string;
  system: string;
  user: string;
  schema: z.ZodSchema<T>;
  maxRetries?: number;
}

export interface LLMResponse<T> {
  data: T;
  isCached: boolean;
  tokensInput: number;
  tokensOutput: number;
  latencyMs: number;
  cacheKey: string;
}

export async function callStructuredLLM<T>(options: LLMRequestOptions<T>): Promise<LLMResponse<T>> {
  const llmMode = (process.env.LLM_MODE || "replay") as "live" | "replay" | "off";
  const model = process.env.LLM_MODEL || "gemini-2.5-flash";
  const apiKey = process.env.LLM_API_KEY || "";

  const { cacheKey, inputHash } = computeCacheKey({
    stage: options.stage,
    promptVersion: options.promptVersion,
    model,
    system: options.system,
    user: options.user,
  });

  // 1. Check cache first
  const cached = await getCachedOutput(cacheKey);
  if (cached) {
    try {
      const parsed = JSON.parse(cached.outputJson);
      const validated = options.schema.parse(parsed);
      return {
        data: validated,
        isCached: true,
        tokensInput: cached.tokensInput,
        tokensOutput: cached.tokensOutput,
        latencyMs: cached.latencyMs,
        cacheKey,
      };
    } catch {
      // If cached value fails zod schema (e.g. schema updated), invalidate or re-run
    }
  }

  // 2. If in replay mode and not in cache, throw CacheMissError
  if (llmMode === "replay") {
    throw new CacheMissError(cacheKey, options.stage);
  }

  if (llmMode === "off") {
    throw new Error(`LLM calls are disabled (LLM_MODE=off) and request missed cache for stage: ${options.stage}`);
  }

  // 3. Live call to Gemini API
  if (!apiKey) {
    throw new Error("Cannot execute live LLM call: LLM_API_KEY is missing from environment.");
  }

  const startTime = Date.now();
  const maxRetries = options.maxRetries || 2;
  let lastError: any = null;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;

      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [
            { role: "user", parts: [{ text: `${options.system}\n\nTask Input:\n${options.user}` }] }
          ],
          generationConfig: {
            temperature: 0,
            responseMimeType: "application/json",
          },
        }),
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Gemini API error [${response.status}]: ${errorText}`);
      }

      const result = await response.json();
      const rawText = result.candidates?.[0]?.content?.parts?.[0]?.text;

      if (!rawText) {
        throw new Error("Empty response from Gemini API");
      }

      const parsedJson = JSON.parse(rawText);
      const validatedData = options.schema.parse(parsedJson);
      const latencyMs = Date.now() - startTime;

      const tokensInput = result.usageMetadata?.promptTokenCount || 0;
      const tokensOutput = result.usageMetadata?.candidatesTokenCount || 0;

      // Save to cache
      await setCachedOutput({
        cacheKey,
        stage: options.stage,
        promptVersion: options.promptVersion,
        model,
        inputHash,
        outputJson: JSON.stringify(validatedData),
        tokensInput,
        tokensOutput,
        latencyMs,
      });

      return {
        data: validatedData,
        isCached: false,
        tokensInput,
        tokensOutput,
        latencyMs,
        cacheKey,
      };
    } catch (err: any) {
      lastError = err;
      if (attempt < maxRetries) {
        // Exponential backoff
        await new Promise((r) => setTimeout(r, 1000 * Math.pow(2, attempt)));
      }
    }
  }

  throw lastError || new Error(`LLM call failed after ${maxRetries} retries.`);
}

