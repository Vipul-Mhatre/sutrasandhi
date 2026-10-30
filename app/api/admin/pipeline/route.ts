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

  // Color-coded 8-step pipeline DAG stages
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
      status: "verified",
      executionMode: "parallel",
      latencyMs: timingMap.get("step-3") || 290,
      itemCount: 5,
    },
    {
      id: "step-4a",
      stepNumber: 4,
      stageName: "STAGE 3A (Policy)",
      label: "Step 4a: Policy Impact & Redline",
      status: "verified",
      executionMode: "parallel",
      latencyMs: timingMap.get("step-4a") || 380,
      itemCount: 7,
    },
    {
      id: "step-4b",
      stepNumber: 4,
      stageName: "STAGE 3B (Process)",
      label: "Step 4b: SOP & Ops Impact",
      status: alerts.some((a) => a.step_number === 4 && a.status === "open") ? "warning" : "verified",
      executionMode: "parallel",
      latencyMs: timingMap.get("step-4b") || 360,
      itemCount: 4,
    },
    {
      id: "step-4c",
      stepNumber: 4,
      stageName: "STAGE 3C (System)",
      label: "Step 4c: Core Banking & Models",
      status: alerts.some((a) => a.step_number === 4 && a.status === "open") ? "warning" : "verified",
      executionMode: "parallel",
      latencyMs: timingMap.get("step-4c") || 410,
      itemCount: 5,
    },
    {
      id: "step-5",
      stepNumber: 5,
      stageName: "STAGE 4 (Capital)",
      label: "Step 5: Level 3 Financial Impact",
      status: "verified",
      executionMode: "sequential",
      latencyMs: timingMap.get("step-5") || 150,
      itemCount: 5,
    },
    {
      id: "step-6",
      stepNumber: 6,
      stageName: "STAGE 4 (Governance)",
      label: "Step 6: Governance Gate & Audit",
      status: alerts.some((a) => a.step_number === 2 && a.status === "open") ? "action_required" : "verified",
      executionMode: "sequential",
      latencyMs: timingMap.get("step-6") || 95,
      itemCount: alerts.length,
    },
  ];

  const openAlertsCount = alerts.filter((a) => a.status === "open").length;
  const criticalCount = alerts.filter((a) => a.status === "open" && a.severity === "high_hitl").length;

  return NextResponse.json({
    runId: "run_active",
    status: criticalCount > 0 ? "action_required" : "operational",
    openAlertsCount,
    criticalCount,
    stages,
    alerts,
    snapshots,
  });
}
