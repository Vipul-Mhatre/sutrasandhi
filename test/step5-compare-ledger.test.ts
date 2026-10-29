import { describe, it, expect, beforeAll } from "vitest";
import { runIngestion } from "../src/server/pipeline/ingest";
import { computeAlignments } from "../src/server/pipeline/align";
import { parseAndApplyPatches } from "../src/server/pipeline/patch";
import { extractAndStoreObligations } from "../src/server/pipeline/obligations";
import { getDb } from "../src/server/db/connection";
import { verifyChain } from "../src/server/audit/chain";

describe("Step 5 Regulatory Compare & Obligation Ledger Tests", () => {
  beforeAll(() => {
    runIngestion();
  });

  describe("Alignment Engine (Mode A: Replacement Compare v1 vs v2)", () => {
    it("computes word-level alignments between 2025 IRAC and 2026 ECL directions", () => {
      const alignments = computeAlignments("doc-irac-2025", "doc-ecl-2026");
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
      const db = getDb();
      const dbAlignments = db
        .prepare("SELECT COUNT(*) as count FROM para_alignments WHERE base_doc_id = ? AND target_doc_id = ?")
        .get("doc-irac-2025", "doc-ecl-2026") as { count: number };
      expect(dbAlignments.count).toBe(alignments.length);
    });
  });

  describe("Patch Consolidation Engine (Mode B: Amendment Directions)", () => {
    it("parses substitution instructions and produces verified derived consolidation", () => {
      const consolidated = parseAndApplyPatches("doc-amend-credit-risk-2026", "doc-irac-2025");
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
    });
  });

  describe("Normative Obligation Ledger Engine", () => {
    it("extracts normative obligations with verified quotes and parameters", () => {
      const stats = extractAndStoreObligations();
      expect(stats.totalExtracted).toBeGreaterThanOrEqual(20);
      expect(stats.verifiedCount).toBe(stats.totalExtracted); // 100% verification

      const db = getDb();
      const obligations = db.prepare("SELECT * FROM obligations").all() as any[];
      expect(obligations.length).toBe(stats.totalExtracted);

      // Check that modalities are strictly normative
      for (const obl of obligations) {
        expect(["shall", "must", "required"]).toContain(obl.modality);
        expect(obl.is_verified).toBe(1);
        expect(obl.quoted_span.length).toBeGreaterThan(0);

        const params = JSON.parse(obl.parameters_json);
        expect(Array.isArray(params)).toBe(true);
      }

      // Verify audit trail entry was recorded
      const auditResult = verifyChain();
      expect(auditResult.ok).toBe(true);
    });
  });
});
