import { describe, it, expect, beforeAll } from "vitest";
import fs from "fs";
import path from "path";
import { seedSyntheticOrg } from "../scripts/seed";
import { getDb } from "../src/server/db/connection";
import { DirectedAcyclicGraph } from "../src/server/graph/dag";
import { verifyChain } from "../src/server/audit/chain";

describe("Step 6 Synthetic Institution & Policy Version Graph Tests", () => {
  beforeAll(() => {
    seedSyntheticOrg();
  });

  describe("Synthetic Institution Seeding & Idempotency", () => {
    it("seeds Demo Bank profile, 5 products, 6 processes, 4 modules, 6 owners, 7 policies, and bindings", () => {
      const db = getDb();

      // Org profile
      const org = db.prepare("SELECT * FROM org_profiles WHERE id = 'org-demo-bank'").get() as any;
      expect(org).toBeDefined();
      expect(org.name).toBe("Demo Bank (synthetic)");
      expect(org.institution_type).toBe("Scheduled Commercial Bank");
      expect(org.loan_book_size_cr).toBe(250000.0);
      expect(org.car_ratio).toBe(0.165);

      // Products (exactly 5 products, exactly 1 negative control)
      const products = db.prepare("SELECT * FROM products ORDER BY code ASC").all() as any[];
      expect(products.length).toBe(5);

      const negativeControl = products.find((p) => p.is_negative_control === 1);
      expect(negativeControl).toBeDefined();
      expect(negativeControl.code).toBe("PROD-RETAIL-SAVINGS");
      expect(negativeControl.exposure_book_cr).toBe(0);
      expect(negativeControl.expected_unaffected).toBe(1);

      // Active loan products have positive exposure
      const activeLoans = products.filter((p) => p.is_negative_control === 0);
      expect(activeLoans.length).toBe(4);
      for (const loan of activeLoans) {
        expect(loan.exposure_book_cr).toBeGreaterThan(0);
      }

      // Processes & Modules
      const processes = db.prepare("SELECT * FROM processes").all();
      expect(processes.length).toBe(6);

      const modules = db.prepare("SELECT * FROM modules").all();
      expect(modules.length).toBe(4);

      // Owners
      const owners = db.prepare("SELECT * FROM owners").all();
      expect(owners.length).toBe(6);

      // Policies & Version Graph
      const policies = db.prepare("SELECT * FROM policies").all();
      expect(policies.length).toBe(7);

      const versions = db.prepare("SELECT * FROM policy_versions").all();
      expect(versions.length).toBe(15);

      const edges = db.prepare("SELECT * FROM policy_version_edges").all();
      expect(edges.length).toBe(9);

      const sections = db.prepare("SELECT * FROM policy_sections").all();
      expect(sections.length).toBe(23);

      const bindings = db.prepare("SELECT * FROM bindings").all();
      expect(bindings.length).toBe(10);
    });

    it("verifies re-seeding is 100% idempotent and non-destructive", () => {
      const stats = seedSyntheticOrg();
      expect(stats.orgSeeded).toBe(true);
      expect(stats.productsCount).toBe(5);
      expect(stats.policiesCount).toBe(7);
      expect(stats.versionsCount).toBe(15);
      expect(stats.edgesCount).toBe(9);

      const auditCheck = verifyChain();
      expect(auditCheck.ok).toBe(true);
    });
  });

  describe("Policy Version DAG: Skip-Version and Multi-Parent Merge", () => {
    it("verifies skip-version (v1.0 -> v2.0) and multi-parent merge (v1.1 + v2.0 -> v3.0) for POL-CREDIT-RISK", () => {
      const db = getDb();

      const versions = db.prepare(`
        SELECT id, version_label FROM policy_versions WHERE policy_id = 'pol-credit-risk'
      `).all() as any[];
      expect(versions.length).toBe(4); // v1.0, v1.1, v2.0, v3.0

      const edges = db.prepare(`
        SELECT e.edge_type, p.version_label as parent, c.version_label as child
        FROM policy_version_edges e
        JOIN policy_versions p ON e.parent_version_id = p.id
        JOIN policy_versions c ON e.child_version_id = c.id
        WHERE p.policy_id = 'pol-credit-risk' AND c.policy_id = 'pol-credit-risk'
      `).all() as any[];

      const dag = new DirectedAcyclicGraph();
      for (const v of versions) {
        dag.addNode(v.version_label);
      }
      for (const e of edges) {
        dag.addEdge(e.parent, e.child);
      }

      // No cycles
      expect(dag.hasCycle()).toBe(false);

      // Direct parents check
      const v2Parents = dag.directParents("v2.0");
      expect(v2Parents).toEqual(["v1.0"]); // Skip-version derived directly from v1.0

      const v3Parents = dag.directParents("v3.0");
      expect(v3Parents).toContain("v1.1");
      expect(v3Parents).toContain("v2.0"); // Multi-parent merge

      // Ancestors check
      const v3Ancestors = dag.ancestors("v3.0");
      expect(v3Ancestors).toContain("v1.0");
      expect(v3Ancestors).toContain("v1.1");
      expect(v3Ancestors).toContain("v2.0");

      // Lowest Common Ancestor (LCA)
      const lca = dag.lowestCommonAncestors("v1.1", "v2.0");
      expect(lca).toEqual(["v1.0"]);

      // Topological Sort Order
      const topo = dag.topoOrder();
      expect(topo.indexOf("v1.0")).toBeLessThan(topo.indexOf("v1.1"));
      expect(topo.indexOf("v1.0")).toBeLessThan(topo.indexOf("v2.0"));
      expect(topo.indexOf("v1.1")).toBeLessThan(topo.indexOf("v3.0"));
      expect(topo.indexOf("v2.0")).toBeLessThan(topo.indexOf("v3.0"));
    });
  });

  describe("Honesty Rule: Automated Grep Verification", () => {
    it("verifies zero fabricated or non-existent RBI circular citations exist in synthetic policies", () => {
      const manifestPath = path.resolve(process.cwd(), "data/corpus/manifest.json");
      const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf-8"));
      const validRbiRefs = new Set(manifest.map((m: any) => m.rbi_ref));

      const policiesPath = path.resolve(process.cwd(), "data/synthetic/policies.json");
      const policiesRaw = fs.readFileSync(policiesPath, "utf-8");

      // Regex detecting any RBI circular citation patterns like RBI/YYYY-YY/... or DOR.STR... or DBR.No...
      const rbiRefRegex = /\b(?:RBI\/\d{4}-\d{2}\/[A-Za-z0-9\/-]+|DOR\.[A-Z0-9\.\/-]+|DBR\.[A-Za-z0-9\.\/-]+)\b/g;
      const matches = policiesRaw.match(rbiRefRegex) || [];

      expect(matches.length).toBeGreaterThan(0); // Policies DO cite real RBI references
      for (const ref of matches) {
        expect(validRbiRefs.has(ref)).toBe(true); // Must exist in genuine manifest!
      }
    });
  });
});

