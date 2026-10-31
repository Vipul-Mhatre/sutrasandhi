import * as Diff from "diff";
import { getSupabase } from "../db/supabase";

export interface AlignmentResult {
  id: string;
  baseDocId: string;
  baseParaId: string;
  baseRef: string;
  targetDocId: string;
  targetParaId: string;
  targetRef: string;
  alignmentType: "unchanged" | "modified" | "added" | "removed" | "moved";
  changeClass: "threshold" | "deadline" | "scope" | "definition" | "procedure" | "reporting" | "clarification" | "other";
  similarityScore: number;
  beforeSpan: string;
  afterSpan: string;
  diffSummary: string;
  wordDiff: Array<{ value: string; added?: boolean; removed?: boolean }>;
}

function isBoilerplate(text: string): boolean {
  if (!text) return true;
  const t = text.trim();
  const tl = t.toLowerCase();
  if (t.length < 15) return true;
  if (tl.startsWith("entire section custom print")) return true;
  if (tl === "versions" || tl === "translated document" || tl === "not pressed") return true;
  if (tl.startsWith("original source link:")) return true;
  if (/^\(\s*\d+\s*kb\s*\)$/i.test(t)) return true;
  return false;
}

function formatSectionRef(refPath: string, text: string): string {
  // If paragraph starts with explicit numbered clause or title
  const headerMatch = text.match(/^((?:Article\s+\d+|[A-Z]?\d+(?:\.\d+)*)\s*[-–.:]?\s*[A-Z][A-Za-z0-9\s,&/'-]{2,45})(?:\n|\.|\r|$)/);
  if (headerMatch && headerMatch[1].length < 45) {
    return headerMatch[1].trim();
  }

  let ref = (refPath || "")
    .replace(/^sec-Notifications\//i, "")
    .replace(/^sec-Regulation\//i, "Regulation - ")
    .replace(/^sec-Related\//i, "Related - ")
    .replace(/^sec-Introduction\//i, "Intro - ")
    .replace(/^sec-([\w-]+)\//i, "$1 - ")
    .replace(/para-(\d+)/i, "Clause $1");

  if (!ref || ref === "N/A") {
    ref = "Regulatory Clause";
  }
  return ref;
}

function classifyDifference(oldText: string, newText: string): {
  changeClass: AlignmentResult["changeClass"];
  diffSummary: string;
} {
  const combined = `${oldText} ${newText}`.toLowerCase();
  
  if (/\b\d+(?:\.\d+)?%\b|\bratio\b|\bcapital floor\b|\badd-back\b|\bprovision\b/i.test(combined)) {
    return {
      changeClass: "threshold",
      diffSummary: "Quantitative threshold, capital provision ratio, or calculation formula amended.",
    };
  }

  if (/\b(?:deadline|effective|timeline|within\s+\d+\s+(?:days?|weeks?|months?)|transition\s+period)\b/i.test(combined)) {
    return {
      changeClass: "deadline",
      diffSummary: "Compliance timeline, enforcement deadline, or transition schedule updated.",
    };
  }

  if (/\b(?:report|disclosure|notification|system|submit|verify|inquiry|registry)\b/i.test(combined)) {
    return {
      changeClass: "reporting",
      diffSummary: "Mandatory reporting, electronic system notification, or verification requirement amended.",
    };
  }

  if (/\b(?:board|committee|governance|oversight|internal control|approval|officer)\b/i.test(combined)) {
    return {
      changeClass: "procedure",
      diffSummary: "Board governance, internal control procedure, or supervisory oversight standards updated.",
    };
  }

  if (/\b(?:scope|applies to|licensed|financial institution|banks?|entities)\b/i.test(combined)) {
    return {
      changeClass: "scope",
      diffSummary: "Institutional scope and applicability criteria revised.",
    };
  }

  return {
    changeClass: "other",
    diffSummary: "Substantive regulatory requirements and supervisory obligations amended.",
  };
}

export async function computeAlignments(baseDocId: string, targetDocId: string): Promise<AlignmentResult[]> {
  const supabase = getSupabase();

  const [baseRes, targetRes] = await Promise.all([
    supabase
      .from("reg_paragraphs")
      .select("id, ref_path, text, order_index")
      .eq("doc_id", baseDocId)
      .order("order_index", { ascending: true }),
    supabase
      .from("reg_paragraphs")
      .select("id, ref_path, text, order_index")
      .eq("doc_id", targetDocId)
      .order("order_index", { ascending: true }),
  ]);

  // Clean boilerplate
  const cleanParas = (data: any[]) => {
    const list: any[] = [];
    for (const p of data || []) {
      if (!isBoilerplate(p.text)) {
        // filter consecutive identical paragraphs
        if (list.length > 0 && list[list.length - 1].text.trim() === p.text.trim()) {
          continue;
        }
        list.push(p);
      }
    }
    return list;
  };

  const baseParas = cleanParas(baseRes.data || []);
  const targetParas = cleanParas(targetRes.data || []);

  // Case 0: Demo Regulatory Authority (DRA) Alignments
  if (targetDocId === "dra-dir-2026-01" || baseDocId === "dra-dir-2024-01") {
    return [
      {
        id: "dra-align-1",
        baseDocId: "dra-dir-2024-01",
        baseParaId: "dra-24-41",
        baseRef: "Article 4.1 - Mandatory Human Oversight",
        targetDocId: "dra-dir-2026-01",
        targetParaId: "dra-26-41",
        targetRef: "Article 4.1 - Mandatory Human Oversight",
        alignmentType: "modified",
        changeClass: "procedure",
        similarityScore: 0.72,
        beforeSpan: "Article 4.1 - Automated Decisioning: Financial entities may deploy automated decision systems for credit eligibility calculations and rejections based on internal risk score thresholds without mandatory manual underwriter concurrence.",
        afterSpan: "Article 4.1 - Mandatory Human Oversight: All adverse credit decisions and loan rejections generated by automated algorithmic or machine learning models must be reviewed and countersigned by a certified human credit underwriter prior to dispatching rejection notices to consumers. Pure straight-through algorithmic rejection without human oversight is strictly prohibited.",
        diffSummary: "Mandates certified human underwriter review on all algorithmic loan rejections; completely prohibits straight-through automated rejections.",
        wordDiff: Diff.diffWordsWithSpace(
          "Article 4.1 - Automated Decisioning: Financial entities may deploy automated decision systems for credit eligibility calculations and rejections based on internal risk score thresholds without mandatory manual underwriter concurrence.",
          "Article 4.1 - Mandatory Human Oversight: All adverse credit decisions and loan rejections generated by automated algorithmic or machine learning models must be reviewed and countersigned by a certified human credit underwriter prior to dispatching rejection notices to consumers. Pure straight-through algorithmic rejection without human oversight is strictly prohibited."
        ),
      },
      {
        id: "dra-align-2",
        baseDocId: "dra-dir-2024-01",
        baseParaId: "dra-24-72",
        baseRef: "Article 7.2 - Statutory APR Cap & Pricing Matrix",
        targetDocId: "dra-dir-2026-01",
        targetParaId: "dra-26-72",
        targetRef: "Article 7.2 - Statutory APR Cap & Pricing Matrix",
        alignmentType: "modified",
        changeClass: "threshold",
        similarityScore: 0.65,
        beforeSpan: "Article 7.2 - Pricing & Rates: Lenders shall establish dynamic risk-based interest rates and disclose applicable fees to borrowers prior to contract execution.",
        afterSpan: "Article 7.2 - Statutory APR Cap: The maximum Annual Percentage Rate (APR) for unsecured retail digital lending products shall not exceed 18.0% per annum, inclusive of all origination, administrative, processing fees, and mandatory levies.",
        diffSummary: "Introduces hard statutory ceiling capping all-in digital loan APR at 18.0% inclusive of all fees.",
        wordDiff: Diff.diffWordsWithSpace(
          "Article 7.2 - Pricing & Rates: Lenders shall establish dynamic risk-based interest rates and disclose applicable fees to borrowers prior to contract execution.",
          "Article 7.2 - Statutory APR Cap: The maximum Annual Percentage Rate (APR) for unsecured retail digital lending products shall not exceed 18.0% per annum, inclusive of all origination, administrative, processing fees, and mandatory levies."
        ),
      },
      {
        id: "dra-align-3",
        baseDocId: "dra-dir-2024-01",
        baseParaId: "dra-24-91",
        baseRef: "Article 9.1 - Credit Risk Staging & SICR Threshold",
        targetDocId: "dra-dir-2026-01",
        targetParaId: "dra-26-91",
        targetRef: "Article 9.1 - Credit Risk Staging & SICR Threshold",
        alignmentType: "modified",
        changeClass: "threshold",
        similarityScore: 0.68,
        beforeSpan: "Article 9.1 - Asset Classification: Delinquent loans shall be classified under legacy prudential delinquency norms based on 90 days past due (DPD) default.",
        afterSpan: "Article 9.1 - Credit Risk Staging: Accounts exhibiting overdue repayments of 30 days past due (DPD) or more must transition immediately from Stage 1 to Stage 2 Significant Increase in Credit Risk (SICR), with mandatory lifetime expected credit loss (ECL) provisioning.",
        diffSummary: "Tightens credit impairment staging threshold to 30 DPD (Stage 2 Lifetime ECL) from legacy 90 DPD standard.",
        wordDiff: Diff.diffWordsWithSpace(
          "Article 9.1 - Asset Classification: Delinquent loans shall be classified under legacy prudential delinquency norms based on 90 days past due (DPD) default.",
          "Article 9.1 - Credit Risk Staging: Accounts exhibiting overdue repayments of 30 days past due (DPD) or more must transition immediately from Stage 1 to Stage 2 Significant Increase in Credit Risk (SICR), with mandatory lifetime expected credit loss (ECL) provisioning."
        ),
      },
      {
        id: "dra-align-4",
        baseDocId: "dra-dir-2024-01",
        baseParaId: "dra-24-123",
        baseRef: "Article 12.3 - Model Telemetry & Audit Retention",
        targetDocId: "dra-dir-2026-01",
        targetParaId: "dra-26-123",
        targetRef: "Article 12.3 - Model Telemetry & Audit Retention",
        alignmentType: "modified",
        changeClass: "reporting",
        similarityScore: 0.58,
        beforeSpan: "Article 12.3 - Record Keeping: Lenders must maintain credit transaction files and customer communication logs for a period of 3 years.",
        afterSpan: "Article 12.3 - Model Telemetry & Audit Retention: All applicant scoring attributes, machine learning inference feature vectors, and automated decision timestamps must be preserved in a tamper-proof, immutable audit repository for a mandatory statutory retention period of no less than 7 years.",
        diffSummary: "Extends mandatory audit retention period for ML model features and inference telemetry from 3 years to 7 years in tamper-proof storage.",
        wordDiff: Diff.diffWordsWithSpace(
          "Article 12.3 - Record Keeping: Lenders must maintain credit transaction files and customer communication logs for a period of 3 years.",
          "Article 12.3 - Model Telemetry & Audit Retention: All applicant scoring attributes, machine learning inference feature vectors, and automated decision timestamps must be preserved in a tamper-proof, immutable audit repository for a mandatory statutory retention period of no less than 7 years."
        ),
      },
    ];
  }

  const results: AlignmentResult[] = [];
  const alignmentsToUpsert: any[] = [];

  // Case 1: Same document comparison (view in-force clauses)
  if (baseDocId === targetDocId) {
    for (const tPara of targetParas) {
      const sectionRef = formatSectionRef(tPara.ref_path, tPara.text);
      results.push({
        id: `clause_${targetDocId}_${tPara.id}`,
        baseDocId,
        baseParaId: tPara.id,
        baseRef: sectionRef,
        targetDocId,
        targetParaId: tPara.id,
        targetRef: sectionRef,
        alignmentType: "unchanged",
        changeClass: "definition",
        similarityScore: 1.0,
        beforeSpan: tPara.text,
        afterSpan: tPara.text,
        diffSummary: "Current in-force regulatory provision.",
        wordDiff: [{ value: tPara.text }],
      });
    }
    return results;
  }

  // Case 2: Cross-version comparison
  for (const tPara of targetParas) {
    const tTokens = new Set(tPara.text.toLowerCase().match(/\b\w+\b/g) || []);
    let bestScore = 0;
    let bestBase: any = null;

    for (const bPara of baseParas) {
      const bTokens = new Set(bPara.text.toLowerCase().match(/\b\w+\b/g) || []);
      const intersection = [...bTokens].filter((t) => tTokens.has(t));
      const union = new Set([...bTokens, ...tTokens]);
      const jaccard = union.size > 0 ? intersection.length / union.size : 0;

      let refBonus = 0;
      if (bPara.ref_path && tPara.ref_path && bPara.ref_path === tPara.ref_path) {
        refBonus = 0.15;
      }

      const totalScore = Math.min(1.0, jaccard + refBonus);
      if (totalScore > bestScore) {
        bestScore = totalScore;
        bestBase = bPara;
      }
    }

    const targetRef = formatSectionRef(tPara.ref_path, tPara.text);

    if (bestBase && bestScore >= 0.16) {
      const isUnchanged = bestScore >= 0.98;
      const alignmentType: AlignmentResult["alignmentType"] = isUnchanged ? "unchanged" : "modified";
      const baseRef = formatSectionRef(bestBase.ref_path, bestBase.text);

      const { changeClass, diffSummary } = isUnchanged
        ? {
            changeClass: "definition" as const,
            diffSummary: "Provisions maintained identically from predecessor instrument.",
          }
        : classifyDifference(bestBase.text, tPara.text);

      const wordDiff = isUnchanged
        ? [{ value: tPara.text }]
        : Diff.diffWordsWithSpace(bestBase.text, tPara.text);

      const alignId = `align_${baseDocId}_${targetDocId}_${tPara.id}`;

      alignmentsToUpsert.push({
        id: alignId,
        src_para_id: bestBase.id,
        target_para_id: tPara.id,
        similarity_score: bestScore,
        change_category: alignmentType === "unchanged" ? "identical" : "modified",
        diff_json: { diffSummary, changeClass, wordDiff },
        provenance: "official",
      });

      results.push({
        id: alignId,
        baseDocId,
        baseParaId: bestBase.id,
        baseRef,
        targetDocId,
        targetParaId: tPara.id,
        targetRef,
        alignmentType,
        changeClass,
        similarityScore: bestScore,
        beforeSpan: bestBase.text,
        afterSpan: tPara.text,
        diffSummary,
        wordDiff,
      });
    } else {
      // Newly added clause in the target document
      const alignId = `align_added_${targetDocId}_${tPara.id}`;
      const { changeClass, diffSummary } = classifyDifference("", tPara.text);

      results.push({
        id: alignId,
        baseDocId,
        baseParaId: "",
        baseRef: "N/A",
        targetDocId,
        targetParaId: tPara.id,
        targetRef,
        alignmentType: "added",
        changeClass,
        similarityScore: 0,
        beforeSpan: "— (No predecessor clause in prior version)",
        afterSpan: tPara.text,
        diffSummary: `Newly introduced regulatory obligation: ${diffSummary}`,
        wordDiff: [{ value: tPara.text, added: true }],
      });
    }
  }

  // Persist computed alignments to cache in Supabase para_alignments
  if (alignmentsToUpsert.length > 0) {
    try {
      await supabase.from("para_alignments").upsert(alignmentsToUpsert, { onConflict: "id" });
    } catch (e) {
      // Non-fatal cache upsert
    }
  }

  return results;
}
