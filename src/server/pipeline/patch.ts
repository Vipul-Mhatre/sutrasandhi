import { getSupabase } from "../db/supabase";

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

export async function parseAndApplyPatches(amendmentDocId: string, targetDocId: string): Promise<ConsolidatedParagraph[]> {
  const supabase = getSupabase();

  const [amendRes, targetRes] = await Promise.all([
    supabase.from("reg_paragraphs").select("id, ref_path, text").eq("doc_id", amendmentDocId),
    supabase.from("reg_paragraphs").select("id, ref_path, text").eq("doc_id", targetDocId),
  ]);

  const amendParas = amendRes.data || [];
  const targetParas = targetRes.data || [];

  const patchOps: PatchOperation[] = [];

  // Parse substitution instructions: e.g. "the words '...' shall be substituted by '...'"
  const subRegex = /the words\s+['"‘“]([^'"’“”]+)['"’“”]\s+shall be substituted by\s+['"‘“]([^'"’“”]+)['"’“”]/i;

  for (const aPara of amendParas) {
    const match = aPara.text.match(subRegex);
    if (match) {
      const oldText = match[1];
      const newText = match[2];
      const patchId = `patch_${amendmentDocId}_${patchOps.length + 1}`;

      let targetFound = false;
      for (const tPara of targetParas) {
        if (tPara.text.includes(oldText)) {
          targetFound = true;
          break;
        }
      }

      const status = targetFound ? "verified" : "needs_review";

      if (!targetFound) {
        const alertId = `alt_patch_mismatch_${patchId}`;
        try {
          await supabase.from("pipeline_alerts").insert({
            id: alertId,
            step_number: 2,
            severity: "high_hitl",
            title: `Patch Substitution Mismatch: "${oldText.slice(0, 32)}…"`,
            what_can_be_done: "The target text specified in the amendment was not found verbatim in predecessor direction paragraphs.",
            plan_text: "Verify whether soft hyphens or whitespace differences caused mismatch; confirm target paragraph version.",
            checklist_json: [
              { id: "c1", label: "Check predecessor direction version", checked: false },
              { id: "c2", label: "Check whitespace / character encodings", checked: false },
              { id: "c3", label: "Perform human-in-the-loop manual patch override", checked: false },
            ],
            status: "open",
          });
        } catch {}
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
    }
  }

  // Apply verified patches to target paragraphs to produce consolidated text
  const consolidatedList: ConsolidatedParagraph[] = [];

  for (const tPara of targetParas) {
    let currentText = tPara.text;
    let isModified = false;
    const applied: PatchOperation[] = [];

    for (const p of patchOps) {
      if (p.status === "verified" && currentText.includes(p.oldText)) {
        currentText = currentText.split(p.oldText).join(p.newText);
        isModified = true;
        applied.push(p);
      }
    }

    consolidatedList.push({
      paraId: tPara.id,
      refPath: tPara.ref_path,
      originalText: tPara.text,
      consolidatedText: currentText,
      isModified,
      appliedPatches: applied,
      provenanceNotice: "Derived consolidation, not an official RBI text",
    });
  }

  return consolidatedList;
}
