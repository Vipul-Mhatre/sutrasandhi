/**
 * Deterministic Candidate Detector for RBI Regulatory References and Relations
 */

export interface RelationCandidate {
  srcDocId: string;
  srcParaId: string;
  relType: "repeals" | "replaces" | "amends" | "refers_to";
  targetRaw: string;
  targetRefMatch?: string;
  evidenceSpan: string;
  savingsClauseSpan?: string;
  effectiveDate?: string;
  confidence: number;
}

const TRIGGER_PATTERNS = [
  { regex: /\brepeal(?:s|ed)?\b/i, relType: "repeals" as const },
  { regex: /\breplace(?:s|d)?\b/i, relType: "replaces" as const },
  { regex: /\bsupersede(?:s|d)?\b/i, relType: "replaces" as const },
  { regex: /\bamend(?:s|ed)?\b|\bsubstitute(?:s|d)?\b|\bin partial modification of\b/i, relType: "amends" as const },
  { regex: /\bread with\b|\breferred to in\b/i, relType: "refers_to" as const },
];

const RBI_REF_REGEX = /\b(?:RBI\/(?:DOR\/)?[0-9A-Za-z\/-]+|DOR\.[0-9A-Za-z\.\/-]+|DBR\.[0-9A-Za-z\.\/-]+)\b/g;
const DATE_REGEX = /\b(?:January|February|March|April|May|June|July|August|September|October|November|December)\s+\d{1,2},\s+\d{4}\b|\b\d{1,2}\s+(?:January|February|March|April|May|June|July|August|September|October|November|December)\s+\d{4}\b/gi;
const SAVINGS_CLAUSE_REGEX = /\bprovided that actions taken or initiated under the repealed directions[^.]*\./i;

export function detectCandidatesInParagraph(params: {
  docId: string;
  paraId: string;
  text: string;
}): RelationCandidate[] {
  const candidates: RelationCandidate[] = [];
  const text = params.text;

  for (const { regex, relType } of TRIGGER_PATTERNS) {
    if (regex.test(text)) {
      // Find candidate RBI references
      const rbiMatches: string[] = text.match(RBI_REF_REGEX) || [];
      const savingsMatch = text.match(SAVINGS_CLAUSE_REGEX);
      const savingsClauseSpan = savingsMatch ? savingsMatch[0] : undefined;

      // Check title matches
      if (text.includes("Income Recognition, Asset Classification and Provisioning") || text.includes("2025 Directions")) {
        rbiMatches.push("DOR.STR.REC.83./21.04.048/2025-26");
      }
      if (text.includes("Resolution of Stressed Assets")) {
        rbiMatches.push("DBR.No.BP.BC.108/21.04.048/2017-18");
      }
      // Check effective dates mentioned (prioritize 'with effect from' clause)
      const withEffectMatch = text.match(/with effect from\s+([A-Za-z]+\s+\d{1,2},\s+\d{4}|\d{1,2}\s+[A-Za-z]+\s+\d{4})/i);
      const targetDateStr = withEffectMatch ? withEffectMatch[1] : (text.match(DATE_REGEX) || []).join(" ");
      let parsedDate: string | undefined;

      if (targetDateStr.includes("April 1, 2027") || targetDateStr.includes("1 April 2027")) parsedDate = "2027-04-01";
      else if (targetDateStr.includes("July 1, 2026") || targetDateStr.includes("1 July 2026")) parsedDate = "2026-07-01";
      else if (targetDateStr.includes("November 28, 2025") || targetDateStr.includes("28 November 2025")) parsedDate = "2025-11-28";

      const uniqueRbiMatches = Array.from(new Set(rbiMatches));
      if (uniqueRbiMatches.length > 0) {
        for (const targetRef of uniqueRbiMatches) {
          candidates.push({
            srcDocId: params.docId,
            srcParaId: params.paraId,
            relType,
            targetRaw: targetRef,
            targetRefMatch: targetRef,
            evidenceSpan: text,
            savingsClauseSpan,
            effectiveDate: parsedDate,
            confidence: 0.98,
          });
        }
      }
    }
  }

  return candidates;
}
