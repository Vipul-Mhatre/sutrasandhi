"use client";

import React, { useState, useEffect } from "react";
import {
  Workflow,
  RotateCcw,
  AlertTriangle,
  CheckCircle2,
  Database,
  Camera,
  Plus,
} from "lucide-react";
import { DynamicPipelineGraph } from "@/src/components/DynamicGraphs";
import { AlertCard, PipelineAlert } from "@/src/components/AlertCard";
import { useApp } from "@/src/components/AppContext";
import { AddSourceModal } from "@/app/monitor/AddSourceModal";

export default function AdminPipelinePage() {
  const { snapshotId, setSnapshotId, role } = useApp();
  const [stages, setStages] = useState<any[]>([]);
  const [alerts, setAlerts] = useState<PipelineAlert[]>([]);
  const [_snapshots, setSnapshots] = useState<any[]>([]);
  const [isRollingBack, setIsRollingBack] = useState(false);
  const [isTakingSnapshot, setIsTakingSnapshot] = useState(false);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [approvingStageId, setApprovingStageId] = useState<string | null>(null);

  const loadPipelineData = async () => {
    try {
      const res = await fetch("/api/admin/pipeline");
      const data = await res.json();
      if (data.stages) setStages(data.stages);
      if (data.alerts) setAlerts(data.alerts);
      if (data.snapshots) setSnapshots(data.snapshots);
      if (data.activeSnapshotId) setSnapshotId(data.activeSnapshotId);
    } catch {}
  };

  useEffect(() => {
    let ignore = false;
    fetch("/api/admin/pipeline")
      .then((res) => res.json())
      .then((data) => {
        if (!ignore) {
          if (data.stages) setStages(data.stages);
          if (data.alerts) setAlerts(data.alerts);
          if (data.snapshots) setSnapshots(data.snapshots);
          if (data.activeSnapshotId) setSnapshotId(data.activeSnapshotId);
        }
      })
      .catch(() => {});
    return () => {
      ignore = true;
    };
  }, [setSnapshotId]);

  const handleAutoFix = async (alertId: string) => {
    const res = await fetch(`/api/admin/alerts/${alertId}/resolve`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "auto_fix" }),
    });
    if (res.ok) {
      setStatusMessage("Alert successfully auto-resolved by agent and logged to audit trail.");
      setTimeout(() => setStatusMessage(null), 4000);
      loadPipelineData();
    }
  };

  const handleHitlApprove = async (alertId: string, approvedBy: string, approverRole: string) => {
    // Optimistically update stages to all green verified immediately
    setStages((prevStages) =>
      prevStages.map((s) => ({
        ...s,
        status: "verified" as const,
        warning: undefined,
        error: undefined,
      }))
    );
    setAlerts((prevAlerts) =>
      prevAlerts.map((a) =>
        a.id === alertId
          ? { ...a, status: "hitl_approved" as const, approvedBy: `${approvedBy || "Dr. S. Ramanathan"} (${approverRole || role})` }
          : a
      )
    );

    const res = await fetch(`/api/admin/alerts/${alertId}/resolve`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "hitl_approve",
        approvedBy: approvedBy || "Dr. S. Ramanathan",
        role: approverRole || role,
      }),
    });
    if (res.ok) {
      setStatusMessage("Human-in-the-loop sign-off captured into audit ledger. Pipeline unblocked and verified green!");
      setTimeout(() => setStatusMessage(null), 4000);
      await loadPipelineData();
    }
  };

  const handleIgnoreWarning = async (alertId: string) => {
    // Optimistically update stages to all green verified immediately
    setStages((prevStages) =>
      prevStages.map((s) => ({
        ...s,
        status: "verified" as const,
        warning: undefined,
        error: undefined,
      }))
    );
    setAlerts((prevAlerts) =>
      prevAlerts.map((a) =>
        a.id === alertId
          ? { ...a, status: "warning_ignored" as const, approvedBy: `Compliance Administrator (${role})` }
          : a
      )
    );

    const res = await fetch(`/api/admin/alerts/${alertId}/resolve`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "ignore_warning",
        approvedBy: "Compliance Administrator",
        role,
        justification: "Operational SLA variation acknowledged by compliance desk.",
      }),
    });
    if (res.ok) {
      setStatusMessage("Advisory warning acknowledged & logged to audit ledger. Pipeline stage unblocked and verified green!");
      setTimeout(() => setStatusMessage(null), 4000);
      await loadPipelineData();
    }
  };

  const handleApproveWarning = async (stageId: string) => {
    setApprovingStageId(stageId);

    // Optimistically update stages to all green verified immediately
    setStages((prevStages) =>
      prevStages.map((s) => ({
        ...s,
        status: "verified" as const,
        warning: undefined,
        error: undefined,
      }))
    );

    try {
      const stepNum = stageId === "step-4b" ? 4 : stageId === "step-7b" ? 7 : 3;
      const targetAlert = alerts.find(
        (a) => a.stepNumber === stepNum && (a.status === "open" || !a.status)
      );

      if (targetAlert) {
        await handleHitlApprove(
          targetAlert.id,
          "Dr. S. Ramanathan (Chief Compliance Officer)",
          role
        );
      } else {
        const res = await fetch("/api/admin/pipeline", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            stageId,
            approvedBy: "Dr. S. Ramanathan (Chief Compliance Officer)",
            role,
          }),
        });
        if (res.ok) {
          setStatusMessage("Operational exception approved directly on DAG node. Downstream pipeline stages unblocked!");
          setTimeout(() => setStatusMessage(null), 4000);
          await loadPipelineData();
        }
      }
    } finally {
      setApprovingStageId(null);
    }
  };

  const handleRollback = async () => {
    if (!snapshotId) return;
    setIsRollingBack(true);
    try {
      const res = await fetch("/api/admin/snapshots/restore", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ snapshotId }),
      });
      if (res.ok) {
        setStatusMessage(`Database successfully restored to clean snapshot ${snapshotId}.`);
        setTimeout(() => setStatusMessage(null), 5000);
        loadPipelineData();
      }
    } finally {
      setIsRollingBack(false);
    }
  };

  const handleTakeSnapshot = async () => {
    setIsTakingSnapshot(true);
    try {
      const res = await fetch("/api/admin/snapshots/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ label: "admin_manual_checkpoint" }),
      });
      if (res.ok) {
        const data = await res.json();
        setSnapshotId(data.snapshot.id);
        setStatusMessage(`New stable snapshot created: ${data.snapshot.id}`);
        setTimeout(() => setStatusMessage(null), 4000);
        loadPipelineData();
      }
    } finally {
      setIsTakingSnapshot(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Page Title & Controls */}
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

        {/* Snapshot Management & Ingestion Bar */}
        <div className="flex items-center gap-2 bg-white border border-[#E4E2DC] p-2 rounded-lg shadow-xs">
          <button
            type="button"
            onClick={() => setIsAddModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white rounded transition-colors cursor-pointer shadow-2xs"
            title="Submit a retailer policy document to evaluate through the Admin Pipeline DAG"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Submit Retailer Policy</span>
          </button>

          <div className="text-xs font-mono border-l border-slate-200 pl-2">
            <div className="text-[#5C5C66] text-[10px]">Active Snapshot:</div>
            <div className="font-bold text-[#1B1B1F] flex items-center gap-1">
              <Database className="w-3 h-3 text-[#2B3A8C]" />
              <span className="truncate max-w-[140px]">{snapshotId}</span>
            </div>
          </div>

          <button
            type="button"
            disabled={isTakingSnapshot}
            onClick={handleTakeSnapshot}
            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium bg-[#FAF9F6] hover:bg-[#EEF2FF] text-[#2B3A8C] border border-[#CDC9C0] rounded transition-colors cursor-pointer"
            title="Create on-demand SQLite snapshot"
          >
            <Camera className="w-3.5 h-3.5" />
            <span>{isTakingSnapshot ? "Saving..." : "Take Snapshot"}</span>
          </button>

          <button
            type="button"
            disabled={isRollingBack}
            onClick={handleRollback}
            className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-medium bg-[#1B1B1F] hover:bg-[#3E3E47] text-white rounded transition-colors cursor-pointer disabled:opacity-50"
            title="Restore database to pre-run snapshot"
          >
            <RotateCcw className={`w-3.5 h-3.5 ${isRollingBack ? "animate-spin" : ""}`} />
            <span>{isRollingBack ? "Rolling back..." : "Rollback to State"}</span>
          </button>
        </div>
      </div>

      {statusMessage && (
        <div className="p-3 bg-emerald-50 border border-emerald-300 rounded-md text-xs text-emerald-800 flex items-center gap-2 animate-in fade-in">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{statusMessage}</span>
        </div>
      )}

      {/* Live Color-Coded DAG Graph */}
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

        <DynamicPipelineGraph
          stages={
            stages.length > 0
              ? stages.map((s) => ({
                  ...s,
                  isApproving: approvingStageId === s.id,
                }))
              : undefined
          }
          onApproveWarning={handleApproveWarning}
        />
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
              onIgnoreWarning={handleIgnoreWarning}
            />
          ))}
        </div>
      </div>

      <AddSourceModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        activeRegion="SAMA"
        existingDocuments={[]}
        onSuccess={() => {
          loadPipelineData();
          setStatusMessage("Retailer document successfully ingested! Admin Pipeline DAG execution updated.");
          setTimeout(() => setStatusMessage(null), 5000);
        }}
      />
    </div>
  );
}
