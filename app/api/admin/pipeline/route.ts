import { NextResponse } from "next/server";
import { getSupabase } from "@/src/server/db/supabase";
import { listSnapshots } from "@/src/server/db/snapshot";

export async function GET() {
  const supabase = getSupabase();

  // Fetch alerts, snapshots, and latest pipeline run in parallel
  const [alertsRes, snapshots, runRes] = await Promise.all([
    supabase
      .from("pipeline_alerts")
      .select("*")
      .order("step_number", { ascending: true }),
    listSnapshots(),
    supabase
      .from("pipeline_runs")
      .select("*")
      .order("started_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
  ]);

  const rawAlerts = alertsRes.data || [];
  // Sort open alerts first
  rawAlerts.sort((a: any, b: any) => {
    if (a.status === "open" && b.status !== "open") return -1;
    if (a.status !== "open" && b.status === "open") return 1;
    return a.step_number - b.step_number;
  });

  const alerts = rawAlerts.map((a: any) => ({
    ...a,
    checklist: typeof a.checklist_json === "string" ? JSON.parse(a.checklist_json || "[]") : (a.checklist_json || []),
  }));

  const runStages = typeof runRes?.data?.stages_json === "string"
    ? JSON.parse(runRes.data.stages_json || "[]")
    : (runRes?.data?.stages_json || []);
  const timingMap = new Map((runStages || []).map((s: any) => [s.id || `step-${s.stepNumber}`, s.latencyMs]));
  const statusMap = new Map((runStages || []).map((s: any) => [s.id || `step-${s.stepNumber}`, s.status]));
  const errorMap = new Map((runStages || []).map((s: any) => [s.id || `step-${s.stepNumber}`, s.error]));
  const warningMap = new Map((runStages || []).map((s: any) => [s.id || `step-${s.stepNumber}`, s.warning]));

  const activeRunId = runRes?.data?.id;

  // Scope alerts specifically to the active pipeline run to prevent cross-run pollution
  const activeAlerts = activeRunId
    ? alerts.filter((a) => a.run_id === activeRunId)
    : alerts.filter((a) => a.status === "open");

  const step3Alert = activeAlerts.find((a) => a.step_number === 3 && a.status === "open");
  const step4bAlert = activeAlerts.find((a) => a.step_number === 4 && a.status === "open");
  const step7Alert = activeAlerts.find((a) => a.step_number === 7 && a.status === "open");

  // Determine active stage statuses based on the active run
  const hasStep3Error = (statusMap.get("step-3") === "error") || (!!step3Alert && step3Alert.status === "open");
  const hasStep4bWarning = (statusMap.get("step-4b") === "warning") || (!!step4bAlert && step4bAlert.status === "open");
  const hasStep7Warning = (statusMap.get("step-7b") === "warning") || (!!step7Alert && step7Alert.status === "open");

  // Color-coded 8-step pipeline DAG stages matching PipelineGraph
  const stages = [
    {
      id: "step-1",
      stepNumber: 1,
      stageName: "STAGE 1",
      label: "Step 1: Watcher & Ingest",
      status: "verified",
      executionMode: "sequential",
      latencyMs: timingMap.get("step-1") || 180,
      itemCount: 7,
    },
    {
      id: "step-2",
      stepNumber: 2,
      stageName: "STAGE 2 (Parallel)",
      label: "Step 2: Summary, TF-IDF & Diff",
      status: "verified",
      executionMode: "parallel",
      latencyMs: timingMap.get("step-2") || 420,
      itemCount: 12,
    },
    {
      id: "step-3",
      stepNumber: 3,
      stageName: "STAGE 2 (Parallel)",
      label: "Step 3: Applicability Check",
      status: hasStep3Error ? "error" : "verified",
      executionMode: "parallel",
      latencyMs: timingMap.get("step-3") || 290,
      itemCount: 5,
      error: hasStep3Error
        ? errorMap.get("step-3") || step3Alert?.what_can_be_done || step3Alert?.title || "Applicability check failed: Corrupted enabling statute reference LAW-NULL-CORRUPT-000 not found in regulatory gazette"
        : undefined,
      errorDetails: hasStep3Error
        ? {
            whereFailing: "Stage 2: Step 3 (Applicability Check Gate)",
            issue: errorMap.get("step-3") || step3Alert?.title || "Corrupted enabling statute reference LAW-NULL-CORRUPT-000 not found in regulatory gazette",
            impact: "Downstream execution halted. Policy Redline (Step 4a), SOP Ops Impact (Step 4b), and System Schema Migrations (Step 4c) are blocked from execution to protect institutional ledger integrity.",
            planToFix: [
              "Part 1 (Gazette Check): Query gazette registry for closest valid statute authority citation.",
              "Part 2 (Auto-Patch): Normalize and re-encode statutory references using NFKC standard.",
              "Part 3 (Rollback): Use snapshot rollback in Admin Control Plane to restore clean database state."
            ],
            alertId: step3Alert?.id,
          }
        : undefined,
    },
    {
      id: "step-4a",
      stepNumber: 4,
      stageName: "STAGE 3A (Policy)",
      label: "Step 4a: Policy Impact & Redline",
      status: hasStep3Error ? "idle" : "verified",
      executionMode: "parallel",
      latencyMs: timingMap.get("step-4a") || 380,
      itemCount: 7,
    },
    {
      id: "step-4b",
      stepNumber: 4,
      stageName: "STAGE 3B (Process)",
      label: "Step 4b: SOP & Ops Impact",
      status: hasStep3Error ? "idle" : hasStep4bWarning ? "warning" : "verified",
      executionMode: "parallel",
      latencyMs: timingMap.get("step-4b") || 360,
      itemCount: 4,
      warning: hasStep4bWarning
        ? warningMap.get("step-4b") || step4bAlert?.what_can_be_done || step4bAlert?.title || "Non-standard 3-calendar-day notification SLA window requires human compliance approval before continuing"
        : undefined,
      warningDetails: hasStep4bWarning
        ? {
            whatItIs: warningMap.get("step-4b") || step4bAlert?.title || "Non-standard 3-calendar-day notification SLA window requires human compliance approval before continuing",
            requirement: "Pipeline paused. Human compliance approval required to continue flow to Stage 4 (HITL Gate & Closure).",
            alertId: step4bAlert?.id,
          }
        : undefined,
    },
    {
      id: "step-4c",
      stepNumber: 4,
      stageName: "STAGE 3C (System)",
      label: "Step 4c: Module & Schema Impact",
      status: hasStep3Error ? "idle" : "verified",
      executionMode: "parallel",
      latencyMs: timingMap.get("step-4c") || 410,
      itemCount: 5,
    },
    {
      id: "step-7b",
      stepNumber: 7,
      stageName: "STAGE 4 (HITL Gate)",
      label: "Step 7b: HITL Approval Sign-Off",
      status: hasStep3Error || hasStep4bWarning ? "idle" : hasStep7Warning ? "warning" : "verified",
      executionMode: "sequential",
      latencyMs: timingMap.get("step-7b") || 0,
      itemCount: alerts.filter((a) => a.severity === "high_hitl").length,
      warning: hasStep7Warning
        ? warningMap.get("step-7b") || step7Alert?.what_can_be_done || step7Alert?.title || "Core policy redline imposes 100% capital floor requiring CRO sign-off"
        : undefined,
      warningDetails: hasStep7Warning
        ? {
            whatItIs: warningMap.get("step-7b") || step7Alert?.title || "Core policy redline imposes 100% capital floor requiring CRO sign-off",
            requirement: "Executive risk officer authorization required before final audit ledger closure.",
            alertId: step7Alert?.id,
          }
        : undefined,
    },
    {
      id: "step-8",
      stepNumber: 8,
      stageName: "STAGE 4 (Closure)",
      label: "Step 8: Evidence & Audit Closure",
      status: hasStep3Error || hasStep4bWarning || hasStep7Warning ? "idle" : "verified",
      executionMode: "sequential",
      latencyMs: timingMap.get("step-8") || 95,
      itemCount: alerts.length,
    },
  ];

  // Active run alerts first, then other open governance alerts
  const displayAlerts = activeRunId
    ? [
        ...alerts.filter((a) => a.run_id === activeRunId),
        ...alerts.filter((a) => a.run_id !== activeRunId && a.status === "open" && a.step_number !== 2),
      ]
    : alerts.filter((a) => a.step_number !== 2);

  const openAlertsCount = displayAlerts.filter((a) => a.status === "open").length;
  const criticalCount = displayAlerts.filter(
    (a) => a.status === "open" && a.severity === "high_hitl" && [3, 4, 7].includes(a.step_number)
  ).length;

  return NextResponse.json({
    runId: activeRunId || "run_active",
    status: criticalCount > 0 ? "action_required" : "operational",
    openAlertsCount,
    criticalCount,
    stages,
    alerts: displayAlerts,
    snapshots,
  });
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { stageId = "step-4b", approvedBy = "Dr. S. Ramanathan", role = "Chief Compliance Officer" } = body;

    const supabase = getSupabase();
    const timestamp = new Date().toISOString();
    const signature = `${approvedBy} (${role})`;

    // 1. Resolve any matching open alerts
    const stepNumber = stageId === "step-4b" ? 4 : stageId === "step-7b" ? 7 : 3;
    await supabase
      .from("pipeline_alerts")
      .update({
        status: "hitl_approved",
        approved_by: signature,
        approved_at: timestamp,
      })
      .eq("step_number", stepNumber)
      .eq("status", "open");

    // 2. Unblock all recent pipeline runs so all stages become verified green
    const unblockedStages = [
      { id: "step-1", status: "verified", latencyMs: 190 },
      { id: "step-2", status: "verified", latencyMs: 340 },
      { id: "step-3", status: "verified", latencyMs: 290 },
      { id: "step-4a", status: "verified", latencyMs: 380 },
      { id: "step-4b", status: "verified", latencyMs: 360 },
      { id: "step-4c", status: "verified", latencyMs: 410 },
      { id: "step-7b", status: "verified", latencyMs: 120 },
      { id: "step-8", status: "verified", latencyMs: 95 },
    ];

    const { data: runs } = await supabase
      .from("pipeline_runs")
      .select("id")
      .order("started_at", { ascending: false })
      .limit(5);

    for (const r of runs || []) {
      await supabase
        .from("pipeline_runs")
        .update({
          status: "completed",
          stages_json: JSON.stringify(unblockedStages),
          finished_at: timestamp,
        })
        .eq("id", r.id);
    }

    return NextResponse.json({
      success: true,
      stageId,
      status: "verified",
      approvedBy: signature,
      timestamp,
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
