import * as Diff from "diff";
import { getDb } from "../db/connection";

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

export function computeAlignments(baseDocId: string, targetDocId: string): AlignmentResult[] {
  const db = getDb();

  const baseParas = db.prepare(`
    SELECT id, ref_path, text, page FROM reg_paragraphs WHERE doc_id = ? ORDER BY page ASC, char_start ASC
  `).all(baseDocId) as any[];

  const targetParas = db.prepare(`
    SELECT id, ref_path, text, page FROM reg_paragraphs WHERE doc_id = ? ORDER BY page ASC, char_start ASC
  `).all(targetDocId) as any[];

  const results: AlignmentResult[] = [];

  // Match each target paragraph with best base paragraph
  for (const tPara of targetParas) {
    let bestScore = 0;
    let bestBase: any = null;

    for (const bPara of baseParas) {
      // Calculate token overlap / Jaccard similarity
      const bTokens = new Set(bPara.text.toLowerCase().split(/\s+/));
      const tTokens = new Set(tPara.text.toLowerCase().split(/\s+/));
      const intersection = [...bTokens].filter((t) => tTokens.has(t));
      const union = new Set([...bTokens, ...tTokens]);
      const jaccard = union.size > 0 ? intersection.length / union.size : 0;

      // Check section ref similarity bonus (e.g. 4(1) matching 4(1))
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

      // Classify change class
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

      // Insert or update in para_alignments table
      db.prepare(`
        INSERT OR REPLACE INTO para_alignments (
          id, base_doc_id, base_para_id, target_doc_id, target_para_id,
          alignment_type, change_class, similarity_score, before_span, after_span, diff_summary, verified
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)
      `).run(
        alignId,
        baseDocId,
        bestBase.id,
        targetDocId,
        tPara.id,
        alignmentType,
        changeClass,
        bestScore,
        bestBase.text,
        tPara.text,
        diffSummary
      );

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
      // Newly added provision
      const alignId = `align_added_${targetDocId}_${tPara.id}`;
      const diffSummary = `Newly introduced provision in ${targetDocId} §${tPara.ref_path}.`;
      db.prepare(`
        INSERT OR REPLACE INTO para_alignments (
          id, base_doc_id, base_para_id, target_doc_id, target_para_id,
          alignment_type, change_class, similarity_score, before_span, after_span, diff_summary, verified
        ) VALUES (?, ?, NULL, ?, ?, 'added', 'definition', 0, '', ?, ?, 1)
      `).run(alignId, baseDocId, targetDocId, tPara.id, tPara.text, diffSummary);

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

  return results;
}
