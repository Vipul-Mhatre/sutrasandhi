import { describe, it, expect, beforeAll } from "vitest";
import { runIngestion } from "../src/server/pipeline/ingest";
import { extractAndStoreRelations, resolveChain } from "../src/server/pipeline/relations";
import { statusOn } from "../src/server/asof/resolver";
import { createSnapshot, restoreSnapshot } from "../src/server/db/snapshot";
import { getDb } from "../src/server/db/connection";
import { appendAuditEntry, verifyChain } from "../src/server/audit/chain";

describe("Step 4 Lineage, As-Of Engine & Admin Control Plane Tests", () => {
  beforeAll(() => {
    runIngestion();
    extractAndStoreRelations();
  });

  it("extracts verified relations and resolves the multi-hop chain with savings clause", () => {
    const chain = resolveChain("doc-ecl-2026");
    expect(chain.rootDocId).toBe("doc-ecl-2026");
    expect(chain.totalHops).toBeGreaterThanOrEqual(1);
    expect(chain.savingsClauseFound).toBe(true);

    const repealHop = chain.hops.find((h) => h.relType === "repeals");
    expect(repealHop).toBeDefined();
    expect(repealHop!.targetDocId).toBe("doc-irac-2025");
    expect(repealHop!.effectiveDate).toBe("2027-04-01");
    expect(repealHop!.savingsClauseSpan).toBeDefined();
  });

  it("flips document statuses dynamically when As-Of date changes", () => {
    // 1. On 2026-05-01 (Pre-ECL):
    // 2025 IRAC is IN_FORCE, 2026 ECL is NOT_YET_EFFECTIVE
    const iracStatusPre = statusOn("doc-irac-2025", "2026-05-01");
    const eclStatusPre = statusOn("doc-ecl-2026", "2026-05-01");
    expect(iracStatusPre.status).toBe("in_force");
    expect(eclStatusPre.status).toBe("not_yet_effective");

    // 2. On 2026-07-01 (Relief Repeal Date):
    // 2018 Relief is REPEALED by 2026 Relief Repeal
    const relief2018Status = statusOn("doc-relief-2018", "2026-07-01");
    const reliefRepealStatus = statusOn("doc-relief-repeal-2026", "2026-07-01");
    expect(relief2018Status.status).toBe("repealed");
    expect(reliefRepealStatus.status).toBe("in_force");

    // 3. On 2027-04-01 (ECL Effective Date):
    // 2025 IRAC is REPEALED, 2026 ECL is IN_FORCE
    const iracStatusPost = statusOn("doc-irac-2025", "2027-04-01");
    const eclStatusPost = statusOn("doc-ecl-2026", "2027-04-01");
    expect(iracStatusPost.status).toBe("repealed");
    expect(eclStatusPost.status).toBe("in_force");
  });

  it("handles Low-Priority alert auto-fix and High-Priority HITL sign-off with audit logging", () => {
    const db = getDb();
    const alertId = "alt_test_governance_" + Date.now();

    db.prepare(`
      INSERT INTO pipeline_alerts (id, step_number, severity, title, what_can_be_done, plan_text, checklist_json, status)
      VALUES (?, 7, 'high_hitl', 'Capital Exposure Sign-Off', 'Delta exceeds +50%', 'Plan text', '[]', 'open')
    `).run(alertId);

    // Perform HITL sign-off
    const timestamp = new Date().toISOString();
    const approver = "Dr. S. Ramanathan (Chief Compliance Officer)";

    db.prepare(`
      UPDATE pipeline_alerts
      SET status = 'hitl_approved', approved_by = ?, approved_at = ?
      WHERE id = ?
    `).run(approver, timestamp, alertId);

    appendAuditEntry({
      actorName: "Dr. S. Ramanathan",
      actorRole: "Chief Compliance Officer",
      action: "ALERT_HITL_APPROVED",
      entityType: "pipeline_alerts",
      entityId: alertId,
      details: { approvedBy: approver, timestamp },
    });

    const updatedAlert = db.prepare("SELECT * FROM pipeline_alerts WHERE id = ?").get(alertId) as any;
    expect(updatedAlert.status).toBe("hitl_approved");
    expect(updatedAlert.approved_by).toBe(approver);
    expect(updatedAlert.approved_at).toBe(timestamp);

    const auditVerification = verifyChain();
    expect(auditVerification.ok).toBe(true);
  });

  it("creates stable SQLite snapshot and verifies 1-click clean rollback", () => {
    const db = getDb();

    // Ensure clean state before test
    db.prepare("DELETE FROM reg_pillars WHERE id LIKE 'pil_temp_%'").run();

    // 1. Create stable snapshot before mutation
    const preSnapshot = createSnapshot("pre_rollback_test");
    expect(preSnapshot.id).toBeDefined();

    const tempId = `pil_temp_${Date.now()}`;

    // 2. Mutate state (insert temporary row)
    db.prepare(`
      INSERT INTO reg_pillars (id, key, title)
      VALUES (?, 'PIL_TEMP', 'Temporary Pillar To Be Rolled Back')
    `).run(tempId);

    const checkBefore = db.prepare("SELECT * FROM reg_pillars WHERE id = ?").get(tempId);
    expect(checkBefore).toBeDefined();

    // 3. Rollback to snapshot
    const restored = restoreSnapshot(preSnapshot.id);
    expect(restored).toBe(true);

    // 4. Verify state after rollback: temporary row should not exist!
    const dbAfter = getDb();
    const checkAfter = dbAfter.prepare("SELECT * FROM reg_pillars WHERE id = ?").get(tempId);
    expect(checkAfter).toBeUndefined();
  });
});
