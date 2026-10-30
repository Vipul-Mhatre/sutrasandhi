import crypto from "crypto";
import { getDb } from "../db/connection";
import { generateJiraPayload, JiraTicketPayload } from "../mcp/jira";
import { appendAuditEntry } from "../audit/chain";

export interface RemediationItem {
  id: string;
  assessmentId: string;
  impactLinkId?: string;
  layer: "policy" | "process" | "system";
  title: string;
  ownerRole: string;
  ownerEmail: string;
  dueDate: string;
  acceptanceCriteria: string[];
  status: "open" | "in_progress" | "evidence_submitted" | "verified" | "closed";
  jiraTicket?: JiraTicketPayload;
  evidenceCount?: number;
}

export interface ActionPlanSummary {
  assessmentId: string;
  totalItems: number;
  openCount: number;
  inProgressCount: number;
  closedCount: number;
  items: RemediationItem[];
}

export function generateActionPlan(assessmentId: string = "asmt_ecl_2026"): ActionPlanSummary {
  const db = getDb();

  // Ensure assessment row exists in assessments table
  const existingAsmt = db.prepare("SELECT id FROM assessments WHERE id = ?").get(assessmentId);
  if (!existingAsmt) {
    db.prepare(`
      INSERT INTO assessments (id, event_id, title, status, severity_score, severity_tier, created_at)
      VALUES (?, 'evt-ecl-2026', 'Expected Credit Loss Action Plan Assessment', 'in_review', 8.8, 'high', ?)
    `).run(assessmentId, new Date().toISOString());
  }

  // Clear existing items for this assessment for clean idempotency
  db.prepare("DELETE FROM evidence WHERE remediation_item_id IN (SELECT id FROM remediation_items WHERE assessment_id = ?)").run(assessmentId);
  db.prepare("DELETE FROM remediation_items WHERE assessment_id = ?").run(assessmentId);

  const rawItems: Array<{
    id: string;
    layer: "policy" | "process" | "system";
    title: string;
    ownerRole: string;
    ownerEmail: string;
    dueDate: string;
    acceptanceCriteria: string[];
    obligationKey: string;
    impactLinkId?: string;
  }> = [
    {
      id: "rem-ecl-01",
      layer: "system",
      title: "Develop Three-Stage ECL Staging & SICR 30 DPD Model Engine",
      ownerRole: "Head of Credit Risk & ECL Modeling",
      ownerEmail: "rohan.verma@demobank.synthetic",
      dueDate: "2026-12-31",
      obligationKey: "OBL_ECL_STAGING_CALC",
      impactLinkId: "imp_mod_ecl_engine",
      acceptanceCriteria: [
        "Implement 30 DPD rebuttable presumption rule across retail and MSME loan accounts",
        "Calibrate 12-month PD curves on historical mortgage portfolio",
        "Build discounted cash flow shortfall engine for Stage 2 and Stage 3 lifetime loss measurement",
      ],
    },
    {
      id: "rem-ecl-02",
      layer: "policy",
      title: "Conduct Independent Validation of ECL Risk Estimation Models",
      ownerRole: "Chief Risk Officer",
      ownerEmail: "priya.sharma@demobank.synthetic",
      dueDate: "2027-02-28",
      obligationKey: "OBL_ECL_ANNUAL_VALIDATION",
      impactLinkId: "imp_pol_model_risk",
      acceptanceCriteria: [
        "Engage independent validation team per RBI Master Direction Section 7(2)",
        "Document validation findings and statistical backtesting across PD and LGD models",
        "Present validation report to Audit Committee of the Board and secure formal sign-off",
      ],
    },
    {
      id: "rem-ecl-03",
      layer: "system",
      title: "Configure Core Banking General Ledger Chart of Accounts for Collective Impairment",
      ownerRole: "Chief Technology Officer / IT Systems",
      ownerEmail: "siddharth.gupta@demobank.synthetic",
      dueDate: "2027-03-15",
      obligationKey: "OBL_ECL_GL_ACCOUNTS",
      impactLinkId: "imp_mod_core_ledger",
      acceptanceCriteria: [
        "Create sub-ledger heads for Stage 1 and Stage 2 collective impairment allowances",
        "Configure automated daily provision accrual interface from ECL modeling engine",
        "Verify P&L charge reconciliation and Tier II regulatory capital inclusion limits",
      ],
    },
    {
      id: "rem-ecl-04",
      layer: "policy",
      title: "Redraft & Board-Approve Credit Risk & Loan Loss Provisioning Policy v3.0",
      ownerRole: "Head of Regulatory Compliance",
      ownerEmail: "meera.nair@demobank.synthetic",
      dueDate: "2027-03-25",
      obligationKey: "OBL_ECL_POLICY_UPDATE",
      impactLinkId: "imp_pol_credit_risk",
      acceptanceCriteria: [
        "Incorporate 0.40% mortgage and 0.45% MSME regulatory floors into Section 2.2",
        "Obtain Board of Directors sign-off prior to 1 April 2027 mandatory effective date",
        "Upload board resolution and redlined policy to compliance repository",
      ],
    },
    {
      id: "rem-ecl-05",
      layer: "process",
      title: "Update Retail and MSME Credit Appraisal Checklists",
      ownerRole: "Head of Retail Lending Operations",
      ownerEmail: "ananya.iyer@demobank.synthetic",
      dueDate: "2027-03-31",
      obligationKey: "OBL_ECL_UW_CHECKLIST",
      impactLinkId: "imp_proc_credit_uw",
      acceptanceCriteria: [
        "Revise credit underwriting checklists for retail mortgages",
        "Deploy updated MSME drawing power assessment workflow",
        "Train 150+ underwriting officers on Stage 2 delinquency flags and early warning triggers",
      ],
    },
  ];

  const items: RemediationItem[] = [];

  for (const raw of rawItems) {
    const jiraPayload = generateJiraPayload({
      remediationId: raw.id,
      title: raw.title,
      ownerRole: raw.ownerRole,
      ownerEmail: raw.ownerEmail,
      dueDate: raw.dueDate,
      layer: raw.layer,
      obligationKey: raw.obligationKey,
      rbiReference: "RBI/DOR/2026-27/36",
      acceptanceCriteria: raw.acceptanceCriteria,
    });

    // Safely check if impactLinkId exists in impact_links table to satisfy foreign key
    const impactExists = raw.impactLinkId
      ? db.prepare("SELECT id FROM impact_links WHERE id = ?").get(raw.impactLinkId)
      : null;
    const resolvedImpactId = impactExists ? raw.impactLinkId : null;

    db.prepare(`
      INSERT INTO remediation_items (
        id, assessment_id, impact_link_id, layer, title, owner_role, due_date,
        acceptance_criteria_json, status, jira_ticket_json
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'open', ?)
      ON CONFLICT(id) DO UPDATE SET
        assessment_id = excluded.assessment_id,
        impact_link_id = excluded.impact_link_id,
        layer = excluded.layer,
        title = excluded.title,
        owner_role = excluded.owner_role,
        due_date = excluded.due_date,
        acceptance_criteria_json = excluded.acceptance_criteria_json,
        status = 'open',
        jira_ticket_json = excluded.jira_ticket_json
    `).run(
      raw.id,
      assessmentId,
      resolvedImpactId,
      raw.layer,
      raw.title,
      raw.ownerRole,
      raw.dueDate,
      JSON.stringify(raw.acceptanceCriteria),
      JSON.stringify(jiraPayload)
    );

    items.push({
      id: raw.id,
      assessmentId,
      impactLinkId: raw.impactLinkId,
      layer: raw.layer,
      title: raw.title,
      ownerRole: raw.ownerRole,
      ownerEmail: raw.ownerEmail,
      dueDate: raw.dueDate,
      acceptanceCriteria: raw.acceptanceCriteria,
      status: "open",
      jiraTicket: jiraPayload,
      evidenceCount: 0,
    });
  }

  appendAuditEntry({
    actorName: "Action Plan Engine (Agent Step 6)",
    actorRole: "Pipeline Worker",
    action: "ACTION_PLAN_GENERATED",
    entityType: "remediation_items",
    entityId: assessmentId,
    details: {
      totalItems: items.length,
      ownersAssigned: Array.from(new Set(items.map((i) => i.ownerRole))),
    },
  });

  return {
    assessmentId,
    totalItems: items.length,
    openCount: items.filter((i) => i.status === "open").length,
    inProgressCount: items.filter((i) => i.status === "in_progress").length,
    closedCount: items.filter((i) => i.status === "closed").length,
    items,
  };
}

export function attachEvidence(
  remediationItemId: string,
  evidenceData: {
    evidenceType: "document_link" | "attestation" | "test_result" | "decision_note";
    title: string;
    referenceUri: string;
    attachedBy?: string;
  }
): { evidenceId: string; status: string } {
  const db = getDb();

  const item = db.prepare("SELECT * FROM remediation_items WHERE id = ?").get(remediationItemId) as any;
  if (!item) {
    throw new Error(`Remediation item not found: ${remediationItemId}`);
  }

  const evidenceId = `ev_${remediationItemId}_${Date.now()}`;
  const submittedBy = evidenceData.attachedBy || "Compliance Officer";
  const submittedAt = new Date().toISOString();
  const sha256 = crypto.createHash("sha256").update(evidenceData.referenceUri + (evidenceData.title || "")).digest("hex");

  db.prepare(`
    INSERT INTO evidence (
      id, remediation_item_id, evidence_type, title, reference_uri, submitted_by, submitted_at, sha256
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    evidenceId,
    remediationItemId,
    evidenceData.evidenceType,
    evidenceData.title,
    evidenceData.referenceUri,
    submittedBy,
    submittedAt,
    sha256
  );

  // Update item status to evidence_submitted
  db.prepare("UPDATE remediation_items SET status = 'evidence_submitted' WHERE id = ?").run(remediationItemId);

  appendAuditEntry({
    actorName: evidenceData.attachedBy || "Compliance Officer",
    actorRole: "Evidence Attestation",
    action: "EVIDENCE_ATTACHED",
    entityType: "evidence",
    entityId: evidenceId,
    details: {
      remediationItemId,
      evidenceType: evidenceData.evidenceType,
      title: evidenceData.title,
    },
  });

  return { evidenceId, status: "evidence_submitted" };
}

export function closeRemediationItem(remediationItemId: string, closedBy: string): { success: boolean; status: string } {
  const db = getDb();

  const item = db.prepare("SELECT * FROM remediation_items WHERE id = ?").get(remediationItemId) as any;
  if (!item) {
    throw new Error(`Remediation item not found: ${remediationItemId}`);
  }

  // Audit Closure Gate: item CANNOT transition to closed without attached evidence!
  const evidenceCount = db
    .prepare("SELECT COUNT(*) as count FROM evidence WHERE remediation_item_id = ?")
    .get(remediationItemId) as { count: number };

  if (evidenceCount.count === 0) {
    throw new Error(
      `Governance Gate Blocked: Remediation item ${remediationItemId} cannot be closed without at least one verified evidence record attached.`
    );
  }

  db.prepare("UPDATE remediation_items SET status = 'closed' WHERE id = ?").run(remediationItemId);

  appendAuditEntry({
    actorName: closedBy,
    actorRole: "Compliance Gatekeeper",
    action: "REMEDIATION_ITEM_CLOSED",
    entityType: "remediation_items",
    entityId: remediationItemId,
    details: {
      evidenceCount: evidenceCount.count,
      closedAt: new Date().toISOString(),
    },
  });

  return { success: true, status: "closed" };
}
