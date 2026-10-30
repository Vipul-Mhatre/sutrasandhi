import { describe, it, expect, beforeAll } from "vitest";
import { runIngestion } from "../src/server/pipeline/ingest";
import { extractAndStoreObligations } from "../src/server/pipeline/obligations";
import { seedSyntheticOrg } from "../scripts/seed";
import { evaluateApplicability } from "../src/server/pipeline/applicability";
import { runTriLayerImpact } from "../src/server/pipeline/impact";
import { calculatePortfolioExposure } from "../src/server/assessment/exposure";
import { getSupabase } from "../src/server/db/supabase";
import { verifyChain } from "../src/server/audit/chain";

describe("Step 7 Parallel Applicability, Tri-Layer Impact & Financial Exposure Tests (Checkpoint 2 Gate)", () => {
  beforeAll(async () => {
    await runIngestion();
    await seedSyntheticOrg();
    await extractAndStoreObligations();
  }, 60000);

  describe("Agent Step 3: Applicability Check & Negative Control Guardrail", () => {
    it("evaluates applicability across 5 products and enforces negative control guardrail", async () => {
      const report = await evaluateApplicability("doc-ecl-2026");
      expect(report.totalProductsChecked).toBe(5);
      expect(report.applicableCount).toBe(4); // 4 active lending products
      expect(report.unaffectedCount).toBe(1); // Exactly 1 negative control
      expect(report.negativeControlPassed).toBe(true);

      // Verify Savings Account is strictly unaffected
      const savingsResult = report.results.find((r) => r.productCode === "PROD-RETAIL-SAVINGS");
      expect(savingsResult).toBeDefined();
      expect(savingsResult!.isNegativeControl).toBe(true);
      expect(savingsResult!.isApplicable).toBe(false);
      expect(savingsResult!.status).toBe("unaffected");

      // Verify Commercial Credit products are affected
      const homeLoans = report.results.find((r) => r.productCode === "PROD-RETAIL-HL");
      expect(homeLoans!.isApplicable).toBe(true);
      expect(homeLoans!.status).toBe("affected");
      expect(homeLoans!.applicableClauses.length).toBeGreaterThan(0);

      const msmeLoans = report.results.find((r) => r.productCode === "PROD-COMM-MSME");
      expect(msmeLoans!.isApplicable).toBe(true);
      expect(msmeLoans!.status).toBe("affected");
    }, 30000);
  });

  describe("Agent Steps 4 & 5: Parallel Tri-Layer Fan-Out (Policy, Process, System)", () => {
    it("executes parallel DAG fan-out across all 3 tracks with zero negative control false positives", async () => {
      const summary = await runTriLayerImpact("evt-ecl-2026");
      expect(summary.totalLinks).toBeGreaterThanOrEqual(10);
      expect(summary.policyTrackCount).toBeGreaterThanOrEqual(4);
      expect(summary.processTrackCount).toBeGreaterThanOrEqual(3);
      expect(summary.systemTrackCount).toBeGreaterThanOrEqual(3);
      expect(summary.negativeControlClean).toBe(true);

      // Verify Track A: Policy
      const policyLinks = summary.links.filter((l) => l.layer === "policy");
      const polMustUpdate = policyLinks.filter((l) => l.relation === "must_update");
      expect(polMustUpdate.length).toBeGreaterThanOrEqual(3);

      // Verify Track B: Process
      const procLinks = summary.links.filter((l) => l.layer === "process");
      const eclStagingProc = procLinks.find((l) => l.targetId === "proc-ecl-staging");
      expect(eclStagingProc).toBeDefined();
      expect(eclStagingProc!.relation).toBe("must_update");

      // Verify Track C: System
      const sysLinks = summary.links.filter((l) => l.layer === "system");
      const eclEngineMod = sysLinks.find((l) => l.targetId === "mod-ecl-engine");
      expect(eclEngineMod).toBeDefined();
      expect(eclEngineMod!.relation).toBe("must_update");

      // Verify Negative Control in impact links
      const negControlLink = summary.links.find((l) => l.targetId === "ps-so-v10-sec1");
      expect(negControlLink).toBeDefined();
      expect(negControlLink!.relation).toBe("no_impact");
      expect(negControlLink!.isNegativeControlViolation).toBe(false);

      // Database persistence
      const supabase = getSupabase();
      const { count } = await supabase
        .from("impact_links")
        .select("*", { count: "exact", head: true })
        .eq("event_id", "evt-ecl-2026");
      expect(count).toBe(summary.totalLinks);
    }, 30000);
  });

  describe("Level 3 Financial Impact: Deterministic Portfolio Exposure & CAR Sensitivity", () => {
    it("calculates exact portfolio provisioning deltas and capital sensitivity with verified citations", async () => {
      const assessment = await calculatePortfolioExposure("evt-ecl-2026");

      expect(assessment.totalBookExposureCr).toBe(250000.0);
      expect(assessment.totalIncurredProvisionCr).toBe(742.5);
      expect(assessment.totalModeledEclProvisionCr).toBe(1642.0);
      expect(assessment.netIncrementalProvisionCr).toBe(899.5);

      // CAR Sensitivity
      expect(assessment.baselineCarRatioPct).toBe(16.5);
      expect(assessment.day1PostEclCarRatioPct).toBe(16.14);
      expect(assessment.day1CarImpactBps).toBe(36);

      // 5-Year Transitional Relief
      expect(assessment.transitionalReliefYear1CarPct).toBe(16.43);
      expect(assessment.transitionalReliefYear1Bps).toBe(7);

      // Bucket details
      expect(assessment.buckets.length).toBe(5);

      const hl = assessment.buckets.find((b) => b.productCode === "PROD-RETAIL-HL");
      expect(hl!.bookExposureCr).toBe(110000.0);
      expect(hl!.provisionDeltaCr).toBe(132.0);
      expect(hl!.eclFloorRatePct).toBe(0.40);
      expect(hl!.citationClause).toBe("Chapter II, Section 4(3)");

      const msme = assessment.buckets.find((b) => b.productCode === "PROD-COMM-MSME");
      expect(msme!.bookExposureCr).toBe(65000.0);
      expect(msme!.provisionDeltaCr).toBe(260.0);
      expect(msme!.eclFloorRatePct).toBe(0.45);

      const pl = assessment.buckets.find((b) => b.productCode === "PROD-RETAIL-PL");
      expect(pl!.bookExposureCr).toBe(35000.0);
      expect(pl!.provisionDeltaCr).toBe(507.5);

      const savings = assessment.buckets.find((b) => b.productCode === "PROD-RETAIL-SAVINGS");
      expect(savings!.isNegativeControl).toBe(true);
      expect(savings!.bookExposureCr).toBe(0);
      expect(savings!.provisionDeltaCr).toBe(0);

      // Audit hash chain check
      const auditResult = await verifyChain();
      expect(auditResult.ok).toBe(true);
    }, 30000);
  });
});
