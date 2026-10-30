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

export async function computeAlignments(baseDocId: string, targetDocId: string): Promise<AlignmentResult[]> {
  const supabase = getSupabase();

  const [baseRes, targetRes] = await Promise.all([
    supabase
      .from("reg_paragraphs")
      .select("id, ref_path, text, page")
      .eq("doc_id", baseDocId)
      .order("page", { ascending: true })
      .order("char_start", { ascending: true }),
    supabase
      .from("reg_paragraphs")
      .select("id, ref_path, text, page")
      .eq("doc_id", targetDocId)
      .order("page", { ascending: true })
      .order("char_start", { ascending: true }),
  ]);

  const baseParas = baseRes.data || [];
  const targetParas = targetRes.data || [];

  const results: AlignmentResult[] = [];
  const alignmentsToUpsert: any[] = [];

  // Match each target paragraph with best base paragraph
  for (const tPara of targetParas) {
    let bestScore = 0;
    let bestBase: any = null;

    for (const bPara of baseParas) {
      const bTokens = new Set(bPara.text.toLowerCase().split(/\s+/));
      const tTokens = new Set(tPara.text.toLowerCase().split(/\s+/));
      const intersection = [...bTokens].filter((t) => tTokens.has(t));
      const union = new Set([...bTokens, ...tTokens]);
      const jaccard = union.size > 0 ? intersection.length / union.size : 0;

      let refBonus = 0;
      if (bPara.ref_path.split("(")[0] === tPara.ref_path.split("(")[0]) {
        refBonus = 0.2;
      }

      const totalScore = Math.min(1.0, jaccard + refBonus);
      if (totalScore > bestScore) {
        bestScore = totalScore;
        bestBase = bPara;
      }
    }

    if (bestBase && bestScore >= 0.25) {
      const isUnchanged = bestScore >= 0.98;
      const alignmentType = isUnchanged ? "unchanged" : "modified";

      let changeClass: AlignmentResult["changeClass"] = "other";
      if (tPara.text.includes("Stage 1") || tPara.text.includes("Stage 2") || tPara.text.includes("ECL")) {
        changeClass = "definition";
      } else if (/\b\d+(?:\.\d+)?%\b/.test(tPara.text)) {
        changeClass = "threshold";
      } else if (tPara.text.includes("report") || tPara.text.includes("allowance")) {
        changeClass = "reporting";
      } else if (tPara.text.includes("apply") || tPara.text.includes("banks")) {
        changeClass = "scope";
      }

      const diffSummary = isUnchanged
        ? "Provisions maintained identically from predecessor instrument."
        : `Regulatory shift in ${tPara.ref_path}: transition from legacy rules to expected credit loss methodology.`;

      const wordDiff = Diff.diffWordsWithSpace(bestBase.text, tPara.text);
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
        baseRef: bestBase.ref_path,
        targetDocId,
        targetParaId: tPara.id,
        targetRef: tPara.ref_path,
        alignmentType,
        changeClass,
        similarityScore: bestScore,
        beforeSpan: bestBase.text,
        afterSpan: tPara.text,
        diffSummary,
        wordDiff,
      });
    } else {
      const alignId = `align_added_${targetDocId}_${tPara.id}`;
      const diffSummary = `Newly introduced provision in ${targetDocId} §${tPara.ref_path}.`;

      results.push({
        id: alignId,
        baseDocId,
        baseParaId: "",
        baseRef: "N/A",
        targetDocId,
        targetParaId: tPara.id,
        targetRef: tPara.ref_path,
        alignmentType: "added",
        changeClass: "definition",
        similarityScore: 0,
        beforeSpan: "",
        afterSpan: tPara.text,
        diffSummary,
        wordDiff: [{ value: tPara.text, added: true }],
      });
    }
  }

  if (alignmentsToUpsert.length > 0) {
    try {
      await supabase.from("para_alignments").upsert(alignmentsToUpsert, { onConflict: "id" });
    } catch {}
  }

  return results;
}
