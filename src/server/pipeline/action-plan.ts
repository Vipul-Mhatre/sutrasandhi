import crypto from "crypto";
import { getSupabase } from "../db/supabase";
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

export async function generateActionPlan(assessmentId: string = "asmt_ecl_2026"): Promise<ActionPlanSummary> {
  const supabase = getSupabase();

  // Ensure assessment row exists in assessments table
  const { data: existingAsmt } = await supabase
    .from("assessments")
    .select("id")
    .eq("id", assessmentId)
    .maybeSingle();

  if (!existingAsmt) {
    await supabase.from("assessments").insert({
      id: assessmentId,
      event_id: "evt-ecl-2026",
      title: "Expected Credit Loss Action Plan Assessment",
      status: "in_review",
      severity_score: 8.8,
      severity_tier: "high",
      created_at: new Date().toISOString(),
    });
  }

  // Clear existing items for this assessment for clean idempotency
  const { data: oldItems } = await supabase
    .from("remediation_items")
    .select("id")
    .eq("assessment_id", assessmentId);

  const oldItemIds = (oldItems || []).map((i: any) => i.id);
  if (oldItemIds.length > 0) {
    await supabase.from("evidence").delete().in("remediation_item_id", oldItemIds);
    await supabase.from("remediation_items").delete().eq("assessment_id", assessmentId);
  }

  // Fetch live owners and impact links from Supabase
  const { data: dbOwners } = await supabase.from("org_owners").select("*");
  const ownerEmailMap = new Map((dbOwners || []).map((o: any) => [o.role_title, o.email]));

  const { data: dbImpacts } = await supabase.from("impact_links").select("id, layer, target_id, relation");
  const sysImpact = dbImpacts?.find((i: any) => i.layer === "system" && i.relation === "must_update");
  const polImpact = dbImpacts?.find((i: any) => i.layer === "policy" && i.relation === "must_update");
  const procImpact = dbImpacts?.find((i: any) => i.layer === "process" && i.relation === "must_update");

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
      ownerEmail: ownerEmailMap.get("Head of Credit Risk & ECL Modeling") || "rohan.verma@demobank.synthetic",
      dueDate: "2026-12-31",
      obligationKey: "OBL_ECL_STAGING",
      impactLinkId: sysImpact?.id || "imp_mod_ecl_engine",
      acceptanceCriteria: [
        "Implement 12-month ECL calculation for Stage 1",
        "Implement Lifetime ECL calculation for Stage 2 & 3",
        "Configure automated 30 DPD backstop trigger for SICR staging transfers",
        "Validate calibration against historical 5-year default series",
      ],
    },
    {
      id: "rem-ecl-02",
      layer: "policy",
      title: "Redraft Credit Risk & Loan Loss Provisioning Policy (v3.0)",
      ownerRole: "Chief Risk Officer",
      ownerEmail: ownerEmailMap.get("Chief Risk Officer") || "priya.sharma@demobank.synthetic",
      dueDate: "2026-11-30",
      obligationKey: "OBL_ECL_GOVERNANCE",
      impactLinkId: polImpact?.id || "imp_pol_credit_risk",
      acceptanceCriteria: [
        "Incorporate Board approval mandate for ECL models",
        "Adopt statutory 5-year transitional relief phase-in provisions",
        "Align provisioning definitions with RBI Master Direction 2026",
      ],
    },
    {
      id: "rem-ecl-03",
      layer: "system",
      title: "Configure Core Banking Calibrated Regulatory Floors",
      ownerRole: "Chief Technology Officer / IT Systems",
      ownerEmail: ownerEmailMap.get("Chief Technology Officer / IT Systems") || "siddharth.gupta@demobank.synthetic",
      dueDate: "2027-01-31",
      obligationKey: "OBL_ECL_MORTGAGE_FLOOR",
      impactLinkId: "imp_mod_core_ledger",
      acceptanceCriteria: [
        "Set 0.40% minimum provisioning floor on Home Loan portfolio",
        "Set 0.45% minimum provisioning floor on MSME loan portfolio",
        "Enforce floor override logic when modeled ECL falls below statutory minima",
      ],
    },
    {
      id: "rem-ecl-04",
      layer: "process",
      title: "Establish Quarterly Staging Validation & SICR Review Cadence",
      ownerRole: "Head of Regulatory Compliance",
      ownerEmail: ownerEmailMap.get("Head of Regulatory Compliance") || "meera.nair@demobank.synthetic",
      dueDate: "2027-02-28",
      obligationKey: "OBL_ECL_ANNUAL_VALIDATION",
      impactLinkId: procImpact?.id || "proc-ecl-staging",
      acceptanceCriteria: [
        "Design quarterly portfolio staging review committee charter",
        "Deploy audit sampling methodology for Stage 2 qualitative transfers",
        "Document independent validation workflow for Audit Committee reporting",
      ],
    },
    {
      id: "rem-ecl-05",
      layer: "process",
      title: "Update Retail and MSME Credit Appraisal Checklists",
      ownerRole: "Head of Retail Lending Operations",
      ownerEmail: ownerEmailMap.get("Head of Retail Lending Operations") || "ananya.iyer@demobank.synthetic",
      dueDate: "2027-03-31",
      obligationKey: "OBL_ECL_UW_CHECKLIST",
      impactLinkId: "proc-credit-underwrite",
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

    const impactRes = raw.impactLinkId
      ? await supabase.from("impact_links").select("id").eq("id", raw.impactLinkId).maybeSingle()
      : null;
    const resolvedImpactId = impactRes?.data ? raw.impactLinkId : null;

    await supabase.from("remediation_items").upsert({
      id: raw.id,
      assessment_id: assessmentId,
      impact_link_id: resolvedImpactId,
      layer: raw.layer,
      title: raw.title,
      owner_role: raw.ownerRole,
      due_date: raw.dueDate,
      acceptance_criteria_json: raw.acceptanceCriteria,
      status: "open",
      jira_ticket_json: jiraPayload,
    }, { onConflict: "id" });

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

  await appendAuditEntry({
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

export async function attachEvidence(
  remediationItemId: string,
  evidenceData: {
    evidenceType: "document_link" | "attestation" | "test_result" | "decision_note";
    title: string;
    referenceUri: string;
    attachedBy?: string;
  }
): Promise<{ evidenceId: string; status: string }> {
  const supabase = getSupabase();

  const { data: item, error: itemErr } = await supabase
    .from("remediation_items")
    .select("*")
    .eq("id", remediationItemId)
    .maybeSingle();

  if (itemErr || !item) {
    throw new Error(`Remediation item not found: ${remediationItemId}`);
  }

  const evidenceId = `ev_${remediationItemId}_${Date.now()}`;
  const submittedBy = evidenceData.attachedBy || "Compliance Officer";
  const submittedAt = new Date().toISOString();
  const sha256 = crypto.createHash("sha256").update(evidenceData.referenceUri + (evidenceData.title || "")).digest("hex");

  await supabase.from("evidence").insert({
    id: evidenceId,
    remediation_item_id: remediationItemId,
    evidence_type: evidenceData.evidenceType,
    title: evidenceData.title,
    reference_uri: evidenceData.referenceUri,
    submitted_by: submittedBy,
    submitted_at: submittedAt,
    sha256,
  });

  // Update item status to evidence_submitted
  await supabase
    .from("remediation_items")
    .update({ status: "evidence_submitted" })
    .eq("id", remediationItemId);

  await appendAuditEntry({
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

export async function closeRemediationItem(remediationItemId: string, closedBy: string): Promise<{ success: boolean; status: string }> {
  const supabase = getSupabase();

  const { data: item, error } = await supabase
    .from("remediation_items")
    .select("*")
    .eq("id", remediationItemId)
    .maybeSingle();

  if (error || !item) {
    throw new Error(`Remediation item not found: ${remediationItemId}`);
  }

  // Audit Closure Gate: item CANNOT transition to closed without attached evidence!
  const { count } = await supabase
    .from("evidence")
    .select("*", { count: "exact", head: true })
    .eq("remediation_item_id", remediationItemId);

  if (!count || count === 0) {
    throw new Error(
      `Governance Gate Blocked: Remediation item ${remediationItemId} cannot be closed without at least one verified evidence record attached.`
    );
  }

  await supabase
    .from("remediation_items")
    .update({ status: "closed" })
    .eq("id", remediationItemId);

  await appendAuditEntry({
    actorName: closedBy,
    actorRole: "Compliance Gatekeeper",
    action: "REMEDIATION_ITEM_CLOSED",
    entityType: "remediation_items",
    entityId: remediationItemId,
    details: {
      evidenceCount: count,
      closedAt: new Date().toISOString(),
    },
  });

  return { success: true, status: "closed" };
}
