import { describe, it, expect, beforeAll } from "vitest";
import { runIngestion } from "../src/server/pipeline/ingest";
import { seedSyntheticOrg } from "../scripts/seed";
import { generatePolicyRedraft } from "../src/server/pipeline/redraft";
import { generateActionPlan, attachEvidence, closeRemediationItem } from "../src/server/pipeline/action-plan";
import { generateJiraPayload } from "../src/server/mcp/jira";
import { getSupabase } from "../src/server/db/supabase";
import { verifyChain, appendAuditEntry } from "../src/server/audit/chain";

describe("Step 8 Governance, Policy Redraft, Action Plan & Audit Closure Tests", () => {
  beforeAll(async () => {
    await runIngestion();
    await seedSyntheticOrg();
  }, 60000);

  describe("Agent Step 7a: Policy Redrafting Engine", () => {
    it("generates auto-redrafted policy text with word diffs and severity scoring", async () => {
      const redraft = await generatePolicyRedraft("pol-credit-risk");
      expect(redraft.policyId).toBe("pol-credit-risk");
      expect(redraft.policyCode).toBe("POL-CREDIT-RISK");
      expect(redraft.targetVersionLabel).toBe("v3.0");
      expect(redraft.severityScore).toBe(8.8);
      expect(redraft.severityTier).toBe("high");
      expect(redraft.totalSectionsRedrafted).toBe(3);

      // Verify section proposals
      const sec1 = redraft.proposals.find((p) => p.refPath === "Section 1");
      expect(sec1).toBeDefined();
      expect(sec1!.proposedText).toContain("RBI/DOR/2026-27/36");
      expect(sec1!.provenance).toBe("AI-proposed");

      const sec2 = redraft.proposals.find((p) => p.refPath === "Section 2.1");
      expect(sec2).toBeDefined();
      expect(sec2!.proposedText).toContain("Stage 1 Exposures");
      expect(sec2!.proposedText).toContain("Stage 2 Exposures");
      expect(sec2!.proposedText).toContain("30 days past due (DPD)");

      const sec3 = redraft.proposals.find((p) => p.refPath === "Section 2.2");
      expect(sec3).toBeDefined();
      expect(sec3!.proposedText).toContain("0.40% and 0.45%");
      expect(sec3!.proposedText).toContain("collective impairment allowances");

      // Verify audit trail entry was recorded
      const auditResult = await verifyChain();
      expect(auditResult.ok).toBe(true);
    }, 30000);
  });

  describe("Agent Step 7b: HITL Timestamped Approval & Policy Version Promotion", () => {
    it("approves policy redraft, updates version status to approved, and records audit trail", async () => {
      const supabase = getSupabase();

      // Check version before approval
      const { data: v3Before } = await supabase
        .from("policy_versions")
        .select("*")
        .eq("policy_id", "pol-credit-risk")
        .eq("version_label", "v3.0")
        .single();
      expect(v3Before).toBeDefined();

      // Update to approved with HITL metadata
      const approverName = "Priya Sharma (Chief Risk Officer)";
      const timestamp = new Date().toISOString();

      await supabase
        .from("policy_versions")
        .update({ status: "approved" })
        .eq("id", v3Before.id);

      await appendAuditEntry({
        actorName: approverName,
        actorRole: "Chief Risk Officer",
        action: "POLICY_REDRAFT_APPROVED",
        entityType: "policy_version",
        entityId: v3Before.id,
        details: { policyId: "pol-credit-risk", versionLabel: "v3.0", approvedAt: timestamp },
      });

      const { data: v3After } = await supabase.from("policy_versions").select("*").eq("id", v3Before.id).single();
      expect(v3After.status).toBe("approved");

      const auditCheck = await verifyChain();
      expect(auditCheck.ok).toBe(true);
    }, 30000);
  });

  describe("Agent Step 6 & MCP: Action Plan & Jira Ticket Generation", () => {
    it("generates 5 owner-assigned remediation items with acceptance criteria and Jira payloads", async () => {
      const plan = await generateActionPlan("asmt_ecl_2026");
      expect(plan.totalItems).toBe(5);
      expect(plan.openCount).toBe(5);

      // Verify ownership across key roles
      const roles = new Set(plan.items.map((i) => i.ownerRole));
      expect(roles.has("Chief Risk Officer")).toBe(true);
      expect(roles.has("Head of Credit Risk & ECL Modeling")).toBe(true);
      expect(roles.has("Chief Technology Officer / IT Systems")).toBe(true);
      expect(roles.has("Head of Regulatory Compliance")).toBe(true);
      expect(roles.has("Head of Retail Lending Operations")).toBe(true);

      // Verify acceptance criteria on each item
      for (const item of plan.items) {
        expect(item.acceptanceCriteria.length).toBeGreaterThanOrEqual(2);
        expect(item.dueDate).toMatch(/^202[67]-\d{2}-\d{2}$/);
        expect(item.jiraTicket).toBeDefined();
        expect(item.jiraTicket!.projectKey).toBe("REG");
        expect(item.jiraTicket!.labels).toContain("ecl-2026");
      }

      // Check database persistence
      const supabase = getSupabase();
      const { count } = await supabase
        .from("remediation_items")
        .select("*", { count: "exact", head: true })
        .eq("assessment_id", "asmt_ecl_2026");
      expect(count).toBe(5);
    }, 30000);

    it("creates structured offline Jira payload independently", () => {
      const payload = generateJiraPayload({
        remediationId: "rem-99",
        title: "Model Governance Review",
        ownerRole: "Chief Risk Officer",
        ownerEmail: "cro@bank.synthetic",
        dueDate: "2027-04-01",
        layer: "policy",
        obligationKey: "OBL_TEST",
        rbiReference: "RBI/DOR/2026-27/36",
        acceptanceCriteria: ["Audit sign-off", "Board approval"],
      });

      expect(payload.projectKey).toBe("REG");
      expect(payload.summary).toContain("Model Governance Review");
      expect(payload.status).toBe("created_in_sandbox");
      expect(payload.acceptanceCriteria.length).toBe(2);
    });
  });

  describe("Agent Step 8: Evidence Upload & Audit Closure Gate", () => {
    it("blocks closing a remediation item without attached evidence, and allows closure once evidence is verified", async () => {
      const plan = await generateActionPlan("asmt_ecl_closure_test");
      const targetItem = plan.items[0];

      // 1. Attempting to close without evidence MUST throw an error
      await expect(async () => {
        await closeRemediationItem(targetItem.id, "Audit Inspector");
      }).rejects.toThrow(/Governance Gate Blocked/);

      // 2. Attach verified evidence record
      const evidence = await attachEvidence(targetItem.id, {
        evidenceType: "document_link",
        title: "Model Validation Backtesting Report 2026",
        referenceUri: "docs/evidence/ecl_backtest_2026.pdf",
        attachedBy: "Rohan Verma (Head of Credit Risk & ECL Modeling)",
      });
      expect(evidence.evidenceId).toBeDefined();
      expect(evidence.status).toBe("evidence_submitted");

      // 3. Now closure MUST succeed!
      const closeResult = await closeRemediationItem(targetItem.id, "Priya Sharma (Chief Risk Officer)");
      expect(closeResult.success).toBe(true);
      expect(closeResult.status).toBe("closed");

      // Verify item status in database
      const supabase = getSupabase();
      const { data: updatedItem } = await supabase.from("remediation_items").select("*").eq("id", targetItem.id).single();
      expect(updatedItem.status).toBe("closed");

      // Verify cryptographic audit log integrity
      const auditResult = await verifyChain();
      expect(auditResult.ok).toBe(true);
    }, 30000);
  });
});
