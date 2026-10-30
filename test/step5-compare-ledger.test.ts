import { describe, it, expect, beforeAll } from "vitest";
import { runIngestion } from "../src/server/pipeline/ingest";
import { computeAlignments } from "../src/server/pipeline/align";
import { parseAndApplyPatches } from "../src/server/pipeline/patch";
import { extractAndStoreObligations } from "../src/server/pipeline/obligations";
import { getSupabase } from "../src/server/db/supabase";
import { verifyChain } from "../src/server/audit/chain";

describe("Step 5 Regulatory Compare & Obligation Ledger Tests", () => {
  beforeAll(async () => {
    await runIngestion();
  }, 60000);

  describe("Alignment Engine (Mode A: Replacement Compare v1 vs v2)", () => {
    it("computes word-level alignments between 2025 IRAC and 2026 ECL directions", async () => {
      const alignments = await computeAlignments("doc-irac-2025", "doc-ecl-2026");
      expect(alignments.length).toBeGreaterThan(0);

      // Verify alignment attributes
      const first = alignments[0];
      expect(first.baseDocId).toBe("doc-irac-2025");
      expect(first.targetDocId).toBe("doc-ecl-2026");
      expect(first.wordDiff).toBeDefined();
      expect(first.wordDiff!.length).toBeGreaterThan(0);
      expect(first.similarityScore).toBeGreaterThanOrEqual(0);

      // Check change class classification
      const changeClasses = new Set(alignments.map((a) => a.changeClass));
      expect(changeClasses.size).toBeGreaterThanOrEqual(1);

      // Verify database persistence in para_alignments
      const supabase = getSupabase();
      const { count } = await supabase
        .from("para_alignments")
        .select("*", { count: "exact", head: true })
        .eq("base_doc_id", "doc-irac-2025")
        .eq("target_doc_id", "doc-ecl-2026");
      expect(count).toBe(alignments.length);
    }, 30000);
  });

  describe("Patch Consolidation Engine (Mode B: Amendment Directions)", () => {
    it("parses substitution instructions and produces verified derived consolidation", async () => {
      const consolidated = await parseAndApplyPatches("doc-amend-credit-risk-2026", "doc-irac-2025");
      expect(consolidated.length).toBeGreaterThan(0);

      // Verify provenance label
      for (const item of consolidated) {
        expect(item.provenanceNotice).toBe("Derived consolidation, not an official RBI text");
      }

      // Check for modified paragraphs
      const modified = consolidated.filter((c) => c.isModified);
      expect(modified.length).toBeGreaterThanOrEqual(1);

      const modifiedPara = modified[0];
      expect(modifiedPara.appliedPatches.length).toBeGreaterThan(0);
      expect(modifiedPara.consolidatedText).not.toBe(modifiedPara.originalText);
    }, 30000);
  });

  describe("Normative Obligation Ledger Engine", () => {
    it("extracts normative obligations with verified quotes and parameters", async () => {
      const stats = await extractAndStoreObligations();
      expect(stats.totalExtracted).toBeGreaterThanOrEqual(20);
      expect(stats.verifiedCount).toBe(stats.totalExtracted); // 100% verification

      const supabase = getSupabase();
      const { data: obligations } = await supabase.from("obligations").select("*");
      expect(obligations?.length).toBe(stats.totalExtracted);

      // Check that modalities are strictly normative
      for (const obl of obligations || []) {
        expect(["shall", "must", "required"]).toContain(obl.modality);
        expect(obl.is_verified).toBe(1);
        expect(obl.quoted_span.length).toBeGreaterThan(0);

        const params = typeof obl.parameters_json === "string" ? JSON.parse(obl.parameters_json) : obl.parameters_json;
        expect(Array.isArray(params)).toBe(true);
      }

      // Verify audit trail entry was recorded
      const auditResult = await verifyChain();
      expect(auditResult.ok).toBe(true);
    }, 30000);
  });
});
