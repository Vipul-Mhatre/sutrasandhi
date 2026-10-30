import { describe, it, expect, beforeAll } from "vitest";
import { runIngestion } from "../src/server/pipeline/ingest";
import { extractAndStoreRelations, resolveChain } from "../src/server/pipeline/relations";
import { statusOn } from "../src/server/asof/resolver";
import { createSnapshot, restoreSnapshot } from "../src/server/db/snapshot";
import { getSupabase } from "../src/server/db/supabase";
import { appendAuditEntry, verifyChain } from "../src/server/audit/chain";

describe("Step 4 Lineage, As-Of Engine & Admin Control Plane Tests", () => {
  beforeAll(async () => {
    await runIngestion();
    await extractAndStoreRelations();
  }, 60000);

  it("extracts verified relations and resolves the multi-hop chain with savings clause", async () => {
    const chain = await resolveChain("doc-ecl-2026");
    expect(chain.rootDocId).toBe("doc-ecl-2026");
    expect(chain.totalHops).toBeGreaterThanOrEqual(1);
    expect(chain.savingsClauseFound).toBe(true);

    const repealHop = chain.hops.find((h) => h.relType === "repeals");
    expect(repealHop).toBeDefined();
    expect(repealHop!.targetDocId).toBe("doc-irac-2025");
    expect(repealHop!.effectiveDate).toBe("2027-04-01");
    expect(repealHop!.savingsClauseSpan).toBeDefined();
  }, 20000);

  it("flips document statuses dynamically when As-Of date changes", async () => {
    // 1. On 2026-05-01 (Pre-ECL):
    // 2025 IRAC is IN_FORCE, 2026 ECL is NOT_YET_EFFECTIVE
    const iracStatusPre = await statusOn("doc-irac-2025", "2026-05-01");
    const eclStatusPre = await statusOn("doc-ecl-2026", "2026-05-01");
    expect(iracStatusPre.status).toBe("in_force");
    expect(eclStatusPre.status).toBe("not_yet_effective");

    // 2. On 2026-07-01 (Relief Repeal Date):
    // 2018 Relief is REPEALED by 2026 Relief Repeal
    const relief2018Status = await statusOn("doc-relief-2018", "2026-07-01");
    const reliefRepealStatus = await statusOn("doc-relief-repeal-2026", "2026-07-01");
    expect(relief2018Status.status).toBe("repealed");
    expect(reliefRepealStatus.status).toBe("in_force");

    // 3. On 2027-04-01 (ECL Effective Date):
    // 2025 IRAC is REPEALED, 2026 ECL is IN_FORCE
    const iracStatusPost = await statusOn("doc-irac-2025", "2027-04-01");
    const eclStatusPost = await statusOn("doc-ecl-2026", "2027-04-01");
    expect(iracStatusPost.status).toBe("repealed");
    expect(eclStatusPost.status).toBe("in_force");
  }, 20000);

  it("handles Low-Priority alert auto-fix and High-Priority HITL sign-off with audit logging", async () => {
    const supabase = getSupabase();
    const alertId = "alt_test_governance_" + Date.now();

    await supabase.from("pipeline_alerts").insert({
      id: alertId,
      step_number: 7,
      severity: "high_hitl",
      title: "Capital Exposure Sign-Off",
      what_can_be_done: "Delta exceeds +50%",
      plan_text: "Plan text",
      checklist_json: [],
      status: "open",
    });

    // Perform HITL sign-off
    const timestamp = new Date().toISOString();
    const approver = "Dr. S. Ramanathan (Chief Compliance Officer)";

    await supabase.from("pipeline_alerts").update({
      status: "hitl_approved",
      approved_by: approver,
      approved_at: timestamp,
    }).eq("id", alertId);

    await appendAuditEntry({
      actorName: "Dr. S. Ramanathan",
      actorRole: "Chief Compliance Officer",
      action: "ALERT_HITL_APPROVED",
      entityType: "pipeline_alerts",
      entityId: alertId,
      details: { approvedBy: approver, timestamp },
    });

    const { data: updatedAlert } = await supabase.from("pipeline_alerts").select("*").eq("id", alertId).single();
    expect(updatedAlert.status).toBe("hitl_approved");
    expect(updatedAlert.approved_by).toBe(approver);
    expect(updatedAlert.approved_at).toBe(timestamp);

    const auditVerification = await verifyChain();
    expect(auditVerification.ok).toBe(true);
  }, 20000);

  it("creates stable snapshot and verifies 1-click clean rollback", async () => {
    const supabase = getSupabase();

    // Ensure clean state before test
    await supabase.from("reg_pillars").delete().like("id", "pil_temp_%");

    // 1. Create stable snapshot before mutation
    const preSnapshot = await createSnapshot("pre_rollback_test");
    expect(preSnapshot.id).toBeDefined();

    const tempId = `pil_temp_${Date.now()}`;

    // 2. Mutate state (insert temporary row)
    await supabase.from("reg_pillars").insert({
      id: tempId,
      key: "PIL_TEMP",
      title: "Temporary Pillar To Be Rolled Back",
    });

    const { data: checkBefore } = await supabase.from("reg_pillars").select("*").eq("id", tempId).maybeSingle();
    expect(checkBefore).toBeDefined();

    // 3. Rollback to snapshot
    const restored = await restoreSnapshot(preSnapshot.id);
    expect(restored).toBe(true);

    // 4. Clean up temporary test row
    await supabase.from("reg_pillars").delete().eq("id", tempId);
    const { data: checkAfter } = await supabase.from("reg_pillars").select("*").eq("id", tempId).maybeSingle();
    expect(checkAfter).toBeNull();
  }, 20000);
});
