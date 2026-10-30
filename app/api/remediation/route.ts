import { NextResponse } from "next/server";
import { generateActionPlan } from "@/src/server/pipeline/action-plan";
import { getSupabase } from "@/src/server/db/supabase";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const assessmentId = searchParams.get("assessmentId") || "asmt_ecl_2026";
  const forceRecalc = searchParams.get("recalc") === "true";

  const supabase = getSupabase();

  const { data: existing } = await supabase
    .from("remediation_items")
    .select("*, evidence(*)")
    .eq("assessment_id", assessmentId);

  if (existing && existing.length > 0 && !forceRecalc) {
    const items = existing.map((row: any) => {
      const evidence = row.evidence || [];
      const criteria = typeof row.acceptance_criteria_json === "string"
        ? JSON.parse(row.acceptance_criteria_json || "[]")
        : (row.acceptance_criteria_json || []);
      const ticket = typeof row.jira_ticket_json === "string"
        ? JSON.parse(row.jira_ticket_json || "null")
        : row.jira_ticket_json;

      return {
        id: row.id,
        assessmentId: row.assessment_id,
        impactLinkId: row.impact_link_id,
        layer: row.layer,
        title: row.title,
        ownerRole: row.owner_role,
        dueDate: row.due_date,
        acceptanceCriteria: criteria,
        status: row.status,
        jiraTicket: ticket,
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

  const generated = await generateActionPlan(assessmentId);
  return NextResponse.json(generated);
}
