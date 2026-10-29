import { NextResponse } from "next/server";
import { getDb } from "@/src/server/db/connection";
import { listSnapshots } from "@/src/server/db/snapshot";

export async function GET() {
  const db = getDb();

  // Fetch alerts
  const alerts = db.prepare(`
    SELECT * FROM pipeline_alerts
    ORDER BY CASE WHEN status = 'open' THEN 0 ELSE 1 END, step_number ASC
  `).all() as any[];

  for (const a of alerts) {
    a.checklist = a.checklist_json ? JSON.parse(a.checklist_json) : [];
  }

  // Fetch snapshots
  const snapshots = listSnapshots();

  // Color-coded 8-step pipeline DAG stages
  const stages = [
    {
      id: "step-1",
      stepNumber: 1,
      stageName: "STAGE 1",
      label: "Step 1: Watcher & Ingest",
      status: "verified",
      executionMode: "sequential",
      latencyMs: 180,
      itemCount: 7,
    },
    {
      id: "step-2",
      stepNumber: 2,
      stageName: "STAGE 2 (Parallel)",
      label: "Step 2: Summary, TF-IDF & Diff",
      status: "verified",
      executionMode: "parallel",
      latencyMs: 420,
      itemCount: 12,
    },
    {
      id: "step-3",
      stepNumber: 3,
      stageName: "STAGE 2 (Parallel)",
      label: "Step 3: Applicability Check",
      status: "verified",
      executionMode: "parallel",
      latencyMs: 290,
      itemCount: 5,
    },
    {
      id: "step-4a",
      stepNumber: 4,
      stageName: "STAGE 3A (Policy)",
      label: "Step 4a: Policy Impact & Redline",
      status: "verified",
      executionMode: "parallel",
      latencyMs: 380,
      itemCount: 7,
    },
    {
      id: "step-4b",
      stepNumber: 4,
      stageName: "STAGE 3B (Process)",
      label: "Step 4b: SOP & Ops Impact",
      status: alerts.some((a) => a.step_number === 4 && a.status === "open") ? "warning" : "verified",
      executionMode: "parallel",
      latencyMs: 360,
      itemCount: 6,
    },
    {
      id: "step-4c",
      stepNumber: 4,
      stageName: "STAGE 3C (System)",
      label: "Step 4c: Module & Schema Impact",
      status: "verified",
      executionMode: "parallel",
      latencyMs: 310,
      itemCount: 4,
    },
    {
      id: "step-7b",
      stepNumber: 7,
      stageName: "STAGE 4 (Governance)",
      label: "Step 7b: HITL Approval Sign-Off",
      status: alerts.some((a) => a.step_number === 7 && a.status === "open") ? "warning" : "verified",
      executionMode: "sequential",
      latencyMs: 0,
      itemCount: 1,
    },
    {
      id: "step-8",
      stepNumber: 8,
      stageName: "STAGE 4 (Closure)",
      label: "Step 8: Evidence & Audit Closure",
      status: "verified",
      executionMode: "sequential",
      latencyMs: 140,
      itemCount: 8,
    },
  ];

  return NextResponse.json({
    stages,
    alerts,
    snapshots,
    activeSnapshotId: snapshots[0]?.id || "snap_baseline",
  });
}

