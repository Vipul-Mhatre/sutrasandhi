import { getDb } from "../db/connection";

export interface PatchOperation {
  id: string;
  amendmentDocId: string;
  targetDocId: string;
  opType: "substitute" | "insert" | "delete";
  oldText: string;
  newText: string;
  status: "verified" | "needs_review" | "applied";
}

export interface ConsolidatedParagraph {
  paraId: string;
  refPath: string;
  originalText: string;
  consolidatedText: string;
  isModified: boolean;
  appliedPatches: PatchOperation[];
  provenanceNotice: string;
}

export function parseAndApplyPatches(amendmentDocId: string, targetDocId: string): ConsolidatedParagraph[] {
  const db = getDb();

  const amendParas = db.prepare(`
    SELECT id, ref_path, text FROM reg_paragraphs WHERE doc_id = ?
  `).all(amendmentDocId) as any[];

  const targetParas = db.prepare(`
    SELECT id, ref_path, text FROM reg_paragraphs WHERE doc_id = ?
  `).all(targetDocId) as any[];

  const patchOps: PatchOperation[] = [];

  // Parse substitution instructions: e.g. "the words '...' shall be substituted by '...'"
  const subRegex = /the words\s+['"‘“]([^'"’“”]+)['"’“”]\s+shall be substituted by\s+['"‘“]([^'"’“”]+)['"’“”]/i;

  for (const aPara of amendParas) {
    const match = aPara.text.match(subRegex);
    if (match) {
      const oldText = match[1];
      const newText = match[2];
      const patchId = `patch_${amendmentDocId}_${patchOps.length + 1}`;

      // Check if oldText exists in any target paragraph
      let targetFound = false;
      for (const tPara of targetParas) {
        if (tPara.text.includes(oldText)) {
          targetFound = true;
          break;
        }
      }

      const status = targetFound ? "verified" : "needs_review";

      if (!targetFound) {
        // Raise Admin Alert
        const alertId = `alt_patch_mismatch_${patchId}`;
        db.prepare(`
          INSERT INTO pipeline_alerts (id, step_number, severity, title, what_can_be_done, plan_text, checklist_json, status)
          VALUES (?, 2, 'low_auto', ?, ?, ?, ?, 'open')
        `).run(
          alertId,
          `Patch Consolidation Target Text Not Found: "${oldText}"`,
          `Amendment instruction in ${amendmentDocId} specifies target text "${oldText}" which was not found verbatim in ${targetDocId}.`,
          "Inspect target directions for slight punctuation or word spacing differences; apply normalized whitespace match.",
          JSON.stringify([
            { id: "c1", label: "Check whitespace normalization on target", checked: false },
            { id: "c2", label: "Confirm amendment applies to succeeding version", checked: false },
          ])
        );
      }

      patchOps.push({
        id: patchId,
        amendmentDocId,
        targetDocId,
        opType: "substitute",
        oldText,
        newText,
        status,
      });

      // Insert into patch_ops table
      db.prepare(`
        INSERT OR REPLACE INTO patch_ops (id, amendment_doc_id, target_doc_id, op_type, old_text, new_text, status, verified)
        VALUES (?, ?, ?, 'substitute', ?, ?, ?, ?)
      `).run(patchId, amendmentDocId, targetDocId, oldText, newText, status, targetFound ? 1 : 0);
    }
  }

  // Apply patches onto target paragraphs
  const consolidatedList: ConsolidatedParagraph[] = [];

  for (const tPara of targetParas) {
    let currentText = tPara.text;
    const applied: PatchOperation[] = [];

    for (const patch of patchOps) {
      if (patch.status === "verified" && currentText.includes(patch.oldText)) {
        currentText = currentText.replace(patch.oldText, patch.newText);
        applied.push(patch);
      }
    }

    consolidatedList.push({
      paraId: tPara.id,
      refPath: tPara.ref_path,
      originalText: tPara.text,
      consolidatedText: currentText,
      isModified: applied.length > 0,
      appliedPatches: applied,
      provenanceNotice: "Derived consolidation, not an official RBI text",
    });
  }

  return consolidatedList;
}
