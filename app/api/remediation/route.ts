import { NextResponse } from "next/server";
import { generateActionPlan } from "@/src/server/pipeline/action-plan";
import { getDb } from "@/src/server/db/connection";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const assessmentId = searchParams.get("assessmentId") || "asmt_ecl_2026";
  const forceRecalc = searchParams.get("recalc") === "true";

  const db = getDb();
  const existing = db.prepare("SELECT * FROM remediation_items WHERE assessment_id = ?").all(assessmentId) as any[];

  if (existing.length > 0 && !forceRecalc) {
    const items = existing.map((row) => {
      const evidence = db.prepare("SELECT * FROM evidence WHERE remediation_item_id = ?").all(row.id) as any[];
      return {
        id: row.id,
        assessmentId: row.assessment_id,
        impactLinkId: row.impact_link_id,
        layer: row.layer,
        title: row.title,
        ownerRole: row.owner_role,
        dueDate: row.due_date,
        acceptanceCriteria: row.acceptance_criteria_json ? JSON.parse(row.acceptance_criteria_json) : [],
        status: row.status,
        jiraTicket: row.jira_ticket_json ? JSON.parse(row.jira_ticket_json) : null,
        evidence,
        evidenceCount: evidence.length,
      };
    });

    return NextResponse.json({
      assessmentId,
      totalItems: items.length,
      openCount: items.filter((i) => i.status === "open").length,
      inProgressCount: items.filter((i) => i.status === "in_progress").length,
      evidenceSubmittedCount: items.filter((i) => i.status === "evidence_submitted").length,
      closedCount: items.filter((i) => i.status === "closed").length,
      items,
    });
  }

  const generated = generateActionPlan(assessmentId);
  return NextResponse.json(generated);
}

