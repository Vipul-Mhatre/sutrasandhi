"use client";

import React, { useState } from "react";
import {
  Workflow,
  RotateCcw,
  AlertTriangle,
  CheckCircle2,
  Database,
} from "lucide-react";
import { DynamicPipelineGraph } from "@/src/components/DynamicGraphs";
import { AlertCard, PipelineAlert } from "@/src/components/AlertCard";
import { useApp } from "@/src/components/AppContext";

export default function AdminPipelinePage() {
  const { snapshotId, setSnapshotId } = useApp();
  const [_selectedStage, setSelectedStage] = useState<string>("step-4b");
  const [isRollingBack, setIsRollingBack] = useState(false);
  const [rollbackSuccess, setRollbackSuccess] = useState(false);

  // Initial demo alerts
  const [alerts, setAlerts] = useState<PipelineAlert[]>([
    {
      id: "alt-01",
      stepNumber: 1,
      severity: "low_auto",
      title: "Line-Break Hyphenation Anomaly in Parsed PDF Paragraph",
      whatCanBeDone:
        "PDF parser encountered a soft hyphen across page break in paragraph 4(1)(b) ('clas- sification'). Agent can auto-repair using NFKC unicode normalization.",
      planText:
        "Execute regex whitespace & hyphen repair on reg_paragraphs where char_end aligns with newline; re-verify against source character buffer.",
      checklist: [
        { id: "c1", label: "Extract surrounding sentence context", checked: true },
        { id: "c2", label: "Validate zero semantics change against dictionary", checked: true },
      ],
      status: "open",
    },
    {
      id: "alt-02",
      stepNumber: 7,
      severity: "high_hitl",
      title: "Regulatory Staging Shift: Provisioning Capital Increase Exceeds +50%",
      whatCanBeDone:
        "Transition from legacy incurred loss to forward-looking ECL mandates +₹42.8 Cr additional provision. Requires formal Compliance Officer sign-off under Board-approved Credit Risk Policy.",
      planText:
        "Human-in-the-Loop approval gate: Compliance Officer must verify that synthetic capital ratio remains above regulatory CAR minimum (11.5%) before sealing transition pack.",
      checklist: [
        { id: "c3", label: "Verify Stage 2 SICR definition matches internal policy", checked: false },
        { id: "c4", label: "Confirm capital adequacy buffer covers +₹42.8 Cr delta", checked: false },
        { id: "c5", label: "Validate Savings Account negative control remains 0% affected", checked: true },
      ],
      status: "open",
    },
  ]);

  const handleAutoFix = async (alertId: string) => {
    setAlerts((prev) =>
      prev.map((a) => (a.id === alertId ? { ...a, status: "auto_resolved" } : a))
    );
  };

  const handleHitlApprove = async (alertId: string, approvedBy: string, approverRole: string) => {
    setAlerts((prev) =>
      prev.map((a) =>
        a.id === alertId
          ? {
              ...a,
              status: "hitl_approved",
              approvedBy: `${approvedBy} (${approverRole})`,
              approvedAt: new Date().toISOString(),
            }
          : a
      )
    );
  };

  const handleRollback = async () => {
    setIsRollingBack(true);
    try {
      // In Step 4 / later, call POST /api/admin/snapshots/restore
      await new Promise((r) => setTimeout(r, 800));
      setSnapshotId("snap_restored_" + Date.now().toString().slice(-4));
      setRollbackSuccess(true);
      setTimeout(() => setRollbackSuccess(false), 4000);
    } finally {
      setIsRollingBack(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-purple-100 text-purple-800">
              Admin Control Plane
            </span>
            <span className="text-xs font-mono text-[#5C5C66]">4-Stage Parallel Execution DAG</span>
          </div>
          <h1 className="text-2xl font-bold text-[#1B1B1F]">Pipeline Orchestration &amp; Governance</h1>
          <p className="text-sm text-[#5C5C66] mt-1 font-serif">
            Live color-coded 8-step agentic DAG, structured alerts, Low-Priority Auto-Fix vs. HITL sign-off, and stable-state SQLite snapshot rollback.
          </p>
        </div>

        {/* Snapshot Bar */}
        <div className="flex items-center gap-2 bg-white border border-[#E4E2DC] p-2 rounded-lg shadow-xs">
          <div className="text-xs font-mono">
            <div className="text-[#5C5C66] text-[10px]">Active Snapshot:</div>
            <div className="font-bold text-[#1B1B1F] flex items-center gap-1">
              <Database className="w-3 h-3 text-[#2B3A8C]" />
              <span>{snapshotId}</span>
            </div>
          </div>

          <button
            type="button"
            disabled={isRollingBack}
            onClick={handleRollback}
            className="ml-2 inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-[#F1EFEA] hover:bg-[#E7E4DC] text-[#1B1B1F] border border-[#CDC9C0] rounded transition-colors cursor-pointer disabled:opacity-50"
            title="Restore database to pre-run snapshot"
          >
            <RotateCcw className={`w-3.5 h-3.5 ${isRollingBack ? "animate-spin" : ""}`} />
            <span>{isRollingBack ? "Rolling back..." : "Rollback to Snapshot"}</span>
          </button>
        </div>
      </div>

      {rollbackSuccess && (
        <div className="p-3 bg-emerald-50 border border-emerald-300 rounded-md text-xs text-emerald-800 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          <span>Database successfully restored to clean pre-run snapshot! All state synchronized.</span>
        </div>
      )}

      {/* DAG Graph Component */}
      <div className="bg-white border border-[#E4E2DC] rounded-lg p-5 shadow-xs">
        <div className="flex items-center justify-between border-b border-[#E4E2DC] pb-3 mb-4">
          <div className="flex items-center gap-2">
            <Workflow className="w-4 h-4 text-[#2B3A8C]" />
            <h3 className="font-semibold text-sm text-[#1B1B1F]">
              Live 8-Step Agentic DAG (Parallel Fan-Out)
            </h3>
          </div>
          <div className="flex items-center gap-3 text-xs font-mono">
            <span className="flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-full bg-[#10B981]" />
              <span className="text-[#065F46]">Verified Pass</span>
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-full bg-[#F59E0B]" />
              <span className="text-[#92400E]">Low-Priority Warning</span>
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-full bg-[#3B82F6]" />
              <span className="text-[#1E40AF]">Running</span>
            </span>
          </div>
        </div>

        <DynamicPipelineGraph onSelectStage={(id) => setSelectedStage(id)} />
      </div>

      {/* Structured Alert Cards Section */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-[#B45309]" />
            <h3 className="font-bold text-sm text-[#1B1B1F]">
              Pipeline Alerts &amp; Governance Queue ({alerts.length})
            </h3>
          </div>
          <span className="text-xs text-[#5C5C66]">
            Every error or verification flag surfaces here with actionable remedies.
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {alerts.map((alert) => (
            <AlertCard
              key={alert.id}
              alert={alert}
              onAutoFix={handleAutoFix}
              onHitlApprove={handleHitlApprove}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
