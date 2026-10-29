import { describe, it, expect } from "vitest";
import { DirectedAcyclicGraph } from "../src/server/graph/dag";
import { normalizeText, verifySpan, verifyNumbers } from "../src/server/verify/citation";
import { appendAuditEntry, verifyChain } from "../src/server/audit/chain";
import { can, assertPermission } from "../src/server/rbac/permissions";
import { computeCacheKey, getCachedOutput, setCachedOutput } from "../src/server/llm/cache";
import { callStructuredLLM, CacheMissError } from "../src/server/llm/client";
import { createSnapshot, listSnapshots } from "../src/server/db/snapshot";
import { getDb } from "../src/server/db/connection";
import { statusOn } from "../src/server/asof/resolver";
import { z } from "zod";

describe("Step 2 Core Tests", () => {
  describe("DAG Engine", () => {
    it("handles diamond graphs and topological ordering", () => {
      const dag = new DirectedAcyclicGraph();
      dag.addEdge("A", "B");
      dag.addEdge("A", "C");
      dag.addEdge("B", "D");
      dag.addEdge("C", "D");

      expect(dag.hasCycle()).toBe(false);
      const order = dag.topoOrder();
      expect(order.indexOf("A")).toBeLessThan(order.indexOf("B"));
      expect(order.indexOf("A")).toBeLessThan(order.indexOf("C"));
      expect(order.indexOf("B")).toBeLessThan(order.indexOf("D"));
      expect(order.indexOf("C")).toBeLessThan(order.indexOf("D"));
    });

    it("rejects cycles immediately", () => {
      const dag = new DirectedAcyclicGraph();
      dag.addEdge("A", "B");
      dag.addEdge("B", "C");
      expect(() => dag.addEdge("C", "A")).toThrow(/Cycle detected/);
    });

    it("supports multi-parent merges and skip-version dependencies", () => {
      const dag = new DirectedAcyclicGraph();
      // v1 -> v1.1 -> v3 (linear)
      // v1 -> v2 -> v3 (skip-version branch)
      dag.addEdge("v1.0", "v1.1");
      dag.addEdge("v1.0", "v2.0"); // skip-version
      dag.addEdge("v1.1", "v3.0");
      dag.addEdge("v2.0", "v3.0"); // multi-parent merge into v3.0

      const ancestorsV3 = dag.ancestors("v3.0");
      expect(ancestorsV3).toContain("v1.0");
      expect(ancestorsV3).toContain("v1.1");
      expect(ancestorsV3).toContain("v2.0");

      const diffPair = dag.directParentDiffPair("v2.0");
      expect(diffPair.child).toBe("v2.0");
      expect(diffPair.primaryParent).toBe("v1.0");

      const lca = dag.lowestCommonAncestors("v1.1", "v2.0");
      expect(lca).toEqual(["v1.0"]);
    });
  });

  describe("Citation & Number Verification", () => {
    it("normalizes whitespace, NFKC, soft hyphens and quotes", () => {
      const messy = "clas-\n sification of  ‘standard’   assets—2026";
      const cleaned = normalizeText(messy);
      expect(cleaned).toBe("classification of 'standard' assets-2026");
    });

    it("verifies verbatim quoted span within paragraph", () => {
      const para = "Banks shall make general provision for standard assets at the rate of 0.40 per cent.";
      const span = "standard assets at the rate of 0.40 per cent";
      const result = verifySpan(span, para);
      expect(result.ok).toBe(true);
      expect(result.start).toBeDefined();
    });

    it("flags paraphrased or mismatched quote", () => {
      const para = "Banks shall make general provision for standard assets at 0.40 per cent.";
      const badSpan = "Banks must hold forty basis points on all loans";
      const result = verifySpan(badSpan, para);
      expect(result.ok).toBe(false);
    });

    it("verifies numeric parameters", () => {
      const para = "Standard asset provisioning is 0.40% and substandard is 15.0%.";
      const goodSpan = "rate of 0.40% and 15.0%";
      const badSpan = "rate of 0.50% and 20.0%";

      expect(verifyNumbers(goodSpan, para).ok).toBe(true);
      const badResult = verifyNumbers(badSpan, para);
      expect(badResult.ok).toBe(false);
      expect(badResult.mismatchedNumbers).toContain("0.50%");
      expect(badResult.mismatchedNumbers).toContain("20.0%");
    });
  });

  describe("Audit Hash Chain", () => {
    it("appends entries and verifies tamper-evident integrity", () => {
      const entry1 = appendAuditEntry({
        actorName: "Watcher Agent",
        actorRole: "Pipeline Daemon",
        action: "CIRCULAR_INGESTED",
        entityType: "reg_documents",
        entityId: "doc_test_1",
        details: { rbiRef: "RBI/2026/01", title: "Test Directions" },
      });

      const entry2 = appendAuditEntry({
        actorName: "Dr. S. Ramanathan",
        actorRole: "Compliance Officer",
        action: "HITL_SIGN_OFF",
        entityType: "assessments",
        entityId: "asm_test_1",
        details: { approved: true, exposureDeltaCr: 42.8 },
      });

      expect(entry1.hash).toBeDefined();
      expect(entry2.prev_hash).toBe(entry1.hash);

      const verification = verifyChain();
      expect(verification.ok).toBe(true);
      expect(verification.totalRecords).toBeGreaterThanOrEqual(2);
    });

    it("blocks UPDATE and DELETE via SQLite triggers", () => {
      const db = getDb();
      expect(() => {
        db.prepare("UPDATE audit_log SET actor_name = 'Attacker' WHERE id = 1").run();
      }).toThrow(/Audit log is append-only/);

      expect(() => {
        db.prepare("DELETE FROM audit_log WHERE id = 1").run();
      }).toThrow(/Audit log is append-only/);
    });
  });

  describe("RBAC Permissions", () => {
    it("enforces strict role-action boundaries", () => {
      expect(can("Compliance Analyst", "confirm_impact")).toBe(true);
      expect(can("Compliance Analyst", "hitl_approve")).toBe(false);
      expect(can("Compliance Officer", "hitl_approve")).toBe(true);
      expect(can("Auditor", "hitl_approve")).toBe(false);
      expect(can("Auditor", "view_audit")).toBe(true);
      expect(can("Admin", "create_snapshot")).toBe(true);

      expect(() => assertPermission("Auditor", "trigger_pipeline")).toThrow(/Forbidden/);
    });
  });

  describe("LLM Cache & Replay Mode", () => {
    const testSchema = z.object({
      summary: z.string(),
      score: z.number(),
    });

    it("writes and reads cached LLM outputs", () => {
      const { cacheKey, inputHash } = computeCacheKey({
        stage: "test_stage",
        promptVersion: "v1.0",
        model: "gemini-2.5-flash",
        system: "System prompt",
        user: "User prompt",
      });

      setCachedOutput({
        cacheKey,
        stage: "test_stage",
        promptVersion: "v1.0",
        model: "gemini-2.5-flash",
        inputHash,
        outputJson: JSON.stringify({ summary: "Test Summary", score: 0.95 }),
        tokensInput: 50,
        tokensOutput: 20,
        latencyMs: 150,
      });

      const cached = getCachedOutput(cacheKey);
      expect(cached).not.toBeNull();
      expect(JSON.parse(cached!.outputJson).summary).toBe("Test Summary");
    });

    it("surfaces typed CacheMissError in replay mode on cache miss", async () => {
      process.env.LLM_MODE = "replay";

      await expect(
        callStructuredLLM({
          stage: "unseen_stage_" + Math.random(),
          promptVersion: "v1.0",
          system: "Unseen system",
          user: "Unseen prompt query " + Math.random(),
          schema: testSchema,
        })
      ).rejects.toThrow(CacheMissError);
    });
  });

  describe("Snapshots & As-Of Date Resolution", () => {
    it("creates snapshots and lists them cleanly", () => {
      const snap = createSnapshot("unit_test_snap");
      expect(snap.id).toBeDefined();
      expect(snap.sha256).toBeDefined();

      const allSnaps = listSnapshots();
      expect(allSnaps.some((s) => s.id === snap.id)).toBe(true);
    });

    it("evaluates document status correctly on as-of dates", () => {
      const db = getDb();
      // Seed isolated test documents and relations
      db.prepare(`
        INSERT OR REPLACE INTO reg_pillars (id, key, title)
        VALUES ('pil_unit_test', 'PIL_UNIT_TEST', 'Unit Test Pillar')
      `).run();

      db.prepare(`
        INSERT OR REPLACE INTO reg_documents (id, pillar_id, key, version_label, title, rbi_ref, kind, issued_date, effective_date, sha256)
        VALUES ('doc_irac_unit_test', 'pil_unit_test', 'DOC_IRAC_UNIT_TEST', 'v1', 'IRAC 2025', 'RBI/2025/UT01', 'directions', '2025-11-28', '2025-11-28', 'hash1')
      `).run();

      db.prepare(`
        INSERT OR REPLACE INTO reg_documents (id, pillar_id, key, version_label, title, rbi_ref, kind, issued_date, effective_date, sha256)
        VALUES ('doc_ecl_unit_test', 'pil_unit_test', 'DOC_ECL_UNIT_TEST', 'v3', 'ECL 2026', 'RBI/2026/UT02', 'directions', '2026-04-27', '2027-04-01', 'hash2')
      `).run();

      db.prepare(`
        INSERT OR REPLACE INTO reg_relations (id, src_doc_id, rel_type, target_raw, target_doc_id, effective_date, evidence_span, status)
        VALUES ('rel_unit_test', 'doc_ecl_unit_test', 'repeals', 'IRAC 2025', 'doc_irac_unit_test', '2027-04-01', 'Repeals 2025 Directions', 'verified')
      `).run();

      // Before 2025-11-28 -> not yet effective
      expect(statusOn("doc_irac_unit_test", "2025-01-01").status).toBe("not_yet_effective");
      // On 2026-05-01 -> in force
      expect(statusOn("doc_irac_unit_test", "2026-05-01").status).toBe("in_force");
      // On 2027-04-01 -> repealed by doc_ecl_unit_test
      expect(statusOn("doc_irac_unit_test", "2027-04-01").status).toBe("repealed");

      // doc_ecl_unit_test before 2027-04-01 -> not yet effective
      expect(statusOn("doc_ecl_unit_test", "2026-10-01").status).toBe("not_yet_effective");
      // doc_ecl_unit_test on 2027-04-01 -> in force
      expect(statusOn("doc_ecl_unit_test", "2027-04-01").status).toBe("in_force");
    });
  });
});
