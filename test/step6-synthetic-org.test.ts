import { describe, it, expect, beforeAll } from "vitest";
import fs from "fs";
import path from "path";
import { seedSyntheticOrg } from "../scripts/seed";
import { getSupabase } from "../src/server/db/supabase";
import { DirectedAcyclicGraph } from "../src/server/graph/dag";
import { verifyChain } from "../src/server/audit/chain";

describe("Step 6 Synthetic Institution & Policy Version Graph Tests", () => {
  beforeAll(async () => {
    await seedSyntheticOrg();
  }, 60000);

  describe("Synthetic Institution Seeding & Idempotency", () => {
    it("seeds Demo Bank profile, 5 products, 6 processes, 4 modules, 6 owners, 7 policies, and bindings", async () => {
      const supabase = getSupabase();

      // Org profile
      const { data: org } = await supabase.from("org_profiles").select("*").eq("id", "org-demo-bank").single();
      expect(org).toBeDefined();
      expect(org.name).toBe("Demo Bank (synthetic)");
      expect(org.institution_type).toBe("Scheduled Commercial Bank");
      expect(Number(org.loan_book_size_cr)).toBe(250000.0);
      expect(Number(org.car_ratio)).toBe(0.165);

      // Products (exactly 5 products, exactly 1 negative control)
      const { data: products } = await supabase.from("products").select("*").order("code", { ascending: true });
      expect(products?.length).toBe(5);

      const negativeControl = products?.find((p) => p.is_negative_control === true || p.is_negative_control === 1);
      expect(negativeControl).toBeDefined();
      expect(negativeControl.code).toBe("PROD-RETAIL-SAVINGS");
      expect(Number(negativeControl.exposure_book_cr)).toBe(0);
      expect(Boolean(negativeControl.expected_unaffected)).toBe(true);

      // Active loan products have positive exposure
      const activeLoans = products?.filter((p) => !p.is_negative_control) || [];
      expect(activeLoans.length).toBe(4);
      for (const loan of activeLoans) {
        expect(Number(loan.exposure_book_cr)).toBeGreaterThan(0);
      }

      // Processes & Modules
      const { count: procCount } = await supabase.from("processes").select("*", { count: "exact", head: true });
      expect(procCount).toBe(6);

      const { count: modCount } = await supabase.from("modules").select("*", { count: "exact", head: true });
      expect(modCount).toBe(4);

      // Owners
      const { count: ownerCount } = await supabase.from("org_owners").select("*", { count: "exact", head: true });
      expect(ownerCount).toBe(6);

      // Policies & Version Graph
      const { count: polCount } = await supabase.from("policies").select("*", { count: "exact", head: true });
      expect(polCount).toBe(7);

      const { count: verCount } = await supabase.from("policy_versions").select("*", { count: "exact", head: true });
      expect(verCount).toBe(15);

      const { count: edgeCount } = await supabase.from("policy_version_edges").select("*", { count: "exact", head: true });
      expect(edgeCount).toBe(9);

      const { count: secCount } = await supabase.from("policy_sections").select("*", { count: "exact", head: true });
      expect(secCount).toBe(23);

      const { count: bindCount } = await supabase.from("bindings").select("*", { count: "exact", head: true });
      expect(bindCount).toBe(10);
    }, 30000);

    it("verifies re-seeding is 100% idempotent and non-destructive", async () => {
      const stats = await seedSyntheticOrg();
      expect(stats.orgSeeded).toBe(true);
      expect(stats.productsCount).toBe(5);
      expect(stats.policiesCount).toBe(7);
      expect(stats.versionsCount).toBe(15);
      expect(stats.edgesCount).toBe(9);

      const auditCheck = await verifyChain();
      expect(auditCheck.ok).toBe(true);
    }, 30000);
  });

  describe("Policy Version DAG: Skip-Version and Multi-Parent Merge", () => {
    it("verifies skip-version (v1.0 -> v2.0) and multi-parent merge (v1.1 + v2.0 -> v3.0) for POL-CREDIT-RISK", async () => {
      const supabase = getSupabase();

      const { data: versions } = await supabase
        .from("policy_versions")
        .select("id, version_label")
        .eq("policy_id", "pol-credit-risk");
      expect(versions?.length).toBe(4); // v1.0, v1.1, v2.0, v3.0

      const verMap = new Map((versions || []).map((v) => [v.id, v.version_label]));
      const { data: edgesData } = await supabase
        .from("policy_version_edges")
        .select("parent_version_id, child_version_id");

      const edges = (edgesData || [])
        .filter((e) => verMap.has(e.parent_version_id) && verMap.has(e.child_version_id))
        .map((e) => ({
          parent: verMap.get(e.parent_version_id)!,
          child: verMap.get(e.child_version_id)!,
        }));

      const dag = new DirectedAcyclicGraph();
      for (const v of versions || []) {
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
    }, 30000);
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

