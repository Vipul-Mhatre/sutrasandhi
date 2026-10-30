import { getSupabase } from "../db/supabase";

export interface SpanVerificationResult {
  ok: boolean;
  start?: number;
  end?: number;
  normalizedSpan: string;
  normalizedParagraph: string;
  reason?: string;
}

export interface NumberVerificationResult {
  ok: boolean;
  mismatchedNumbers: string[];
}

/**
 * Normalizes text under NFKC unicode, collapses whitespace,
 * repairs soft line-break hyphens, and normalizes smart quotes and dashes.
 */
export function normalizeText(text: string): string {
  if (!text) return "";

  return text
    .normalize("NFKC")
    // Repair soft-hyphens or hyphen followed by newline and optional whitespace
    .replace(/(\w+)[-\u00AD]\s*\n\s*(\w+)/g, "$1$2")
    // Replace smart quotes and backticks with straight single/double quotes
    .replace(/[\u2018\u2019\u201A\u201B`]/g, "'")
    .replace(/[\u201C\u201D\u201E\u201F]/g, '"')
    // Replace en-dash, em-dash, minus with standard hyphen
    .replace(/[\u2013\u2014\u2212]/g, "-")
    // Collapse newlines and whitespace
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Verifies that a quoted span exists verbatim in the target paragraph text
 * after applying deterministic normalizations.
 */
export function verifySpan(
  quotedSpan: string,
  paragraphText: string,
  options: { emitAlertOnFailure?: boolean; stepNumber?: number; title?: string } = {}
): SpanVerificationResult {
  const normSpan = normalizeText(quotedSpan);
  const normPara = normalizeText(paragraphText);

  if (!normSpan) {
    return {
      ok: false,
      normalizedSpan: normSpan,
      normalizedParagraph: normPara,
      reason: "Quoted span is empty.",
    };
  }

  const idx = normPara.indexOf(normSpan);

  if (idx !== -1) {
    return {
      ok: true,
      start: idx,
      end: idx + normSpan.length,
      normalizedSpan: normSpan,
      normalizedParagraph: normPara,
    };
  }

  // If verification fails, optionally emit an alert into pipeline_alerts
  if (options.emitAlertOnFailure) {
    try {
      const supabase = getSupabase();
      const alertId = "alt_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 6);
      const title = options.title || "Span Verification Mismatch";
      const whatCanBeDone = `Quoted claim "${quotedSpan.slice(0, 60)}..." could not be verified in source paragraph text.`;
      const planText = "Inspect source paragraph and verify whether candidate was paraphrased or modified by LLM.";
      const checklist = [
        { id: "c1", label: "Check paragraph for OCR typographical drift", checked: false },
        { id: "c2", label: "Replace with exact verbatim quote", checked: false },
      ];

      supabase.from("pipeline_alerts").insert({
        id: alertId,
        step_number: options.stepNumber || 2,
        severity: "high_hitl",
        title,
        what_can_be_done: whatCanBeDone,
        plan_text: planText,
        checklist_json: checklist,
        status: "open",
      }).then();
    } catch {
      // Table may not yet exist in early bootstrapping
    }
  }

  return {
    ok: false,
    normalizedSpan: normSpan,
    normalizedParagraph: normPara,
    reason: "Quoted span does not exist verbatim in source paragraph.",
  };
}

/**
 * Extracts all numbers (integers, decimals, percentages, dates) from span
 * and verifies that every number appears in the target paragraph text.
 */
export function verifyNumbers(span: string, paragraphText: string): NumberVerificationResult {
  const numberRegex = /\b\d+(?:\.\d+)?%?/g;
  const spanNumbers = span.match(numberRegex) || [];
  const paraNumbers = new Set(paragraphText.match(numberRegex) || []);

  const mismatched: string[] = [];
  for (const num of spanNumbers) {
    if (!paraNumbers.has(num)) {
      mismatched.push(num);
    }
  }

  return {
    ok: mismatched.length === 0,
    mismatchedNumbers: mismatched,
  };
}
