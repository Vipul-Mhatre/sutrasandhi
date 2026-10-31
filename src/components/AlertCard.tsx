"use client";

import React, { useState } from "react";
import { AlertTriangle, Wrench, ShieldAlert, CheckSquare, Square, CheckCircle, Clock } from "lucide-react";
import { useApp } from "./AppContext";

export interface PipelineAlert {
  id: string;
  runId?: string;
  stepNumber: number;
  severity: "low_auto" | "high_hitl" | "warning_ignorable" | "warning";
  title: string;
  whatCanBeDone: string;
  planText: string;
  checklist: Array<{ id: string; label: string; checked: boolean }>;
  status: "open" | "auto_resolved" | "hitl_approved" | "warning_ignored" | "rolled_back";
  approvedBy?: string;
  approvedAt?: string;
}

export interface AlertCardProps {
  alert: PipelineAlert;
  onAutoFix?: (alertId: string) => Promise<void> | void;
  onHitlApprove?: (alertId: string, approvedBy: string, role: string) => Promise<void> | void;
  onIgnoreWarning?: (alertId: string) => Promise<void> | void;
  className?: string;
}

export function AlertCard({ alert, onAutoFix, onHitlApprove, onIgnoreWarning, className = "" }: AlertCardProps) {
  const { role } = useApp();
  const [checklist, setChecklist] = useState(alert.checklist || []);
  const [isProcessing, setIsProcessing] = useState(false);

  const isWarning =
    alert.severity === "warning_ignorable" ||
    alert.severity === "warning" ||
    (alert.title && (alert.title.toLowerCase().includes("warning") || alert.title.toLowerCase().includes("sla")));
  const isLowAuto = alert.severity === "low_auto" && !isWarning;
  const isResolved =
    alert.status === "auto_resolved" ||
    alert.status === "hitl_approved" ||
    alert.status === "warning_ignored";

  const toggleItem = (index: number) => {
    if (isResolved) return;
    const next = [...checklist];
    next[index] = { ...next[index], checked: !next[index].checked };
    setChecklist(next);
  };

  const allChecked = checklist.length === 0 || checklist.every((c) => c.checked);

  const handleAutoFix = async () => {
    if (!onAutoFix) return;
    setIsProcessing(true);
    try {
      await onAutoFix(alert.id);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleHitlApprove = async () => {
    if (!onHitlApprove) return;
    setIsProcessing(true);
    try {
      await onHitlApprove(alert.id, "Dr. S. Ramanathan (Chief Compliance Officer)", role);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleIgnoreWarning = async () => {
    if (!onIgnoreWarning) return;
    setIsProcessing(true);
    try {
      await onIgnoreWarning(alert.id);
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div
      className={`border rounded-lg p-5 bg-white shadow-xs transition-all ${
        isResolved
          ? "border-emerald-200 bg-emerald-50/20"
          : isWarning
          ? "border-amber-300 bg-amber-50/20"
          : isLowAuto
          ? "border-purple-200 bg-purple-50/10"
          : "border-rose-300 bg-rose-50/15"
      } ${className}`}
    >
      {/* Alert Header */}
      <div className="flex items-start justify-between gap-3 mb-3">
        <div className="flex items-center gap-2">
          {isResolved ? (
            <CheckCircle className="w-5 h-5 text-emerald-600 shrink-0" />
          ) : isWarning ? (
            <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0" />
          ) : isLowAuto ? (
            <Wrench className="w-5 h-5 text-purple-600 shrink-0" />
          ) : (
            <ShieldAlert className="w-5 h-5 text-rose-600 shrink-0" />
          )}
          <div>
            <div className="flex items-center gap-2">
              <span
                className={`text-[11px] font-mono px-2 py-0.5 rounded uppercase font-semibold ${
                  isWarning
                    ? "bg-amber-100 text-amber-900"
                    : isLowAuto
                    ? "bg-purple-100 text-purple-800"
                    : "bg-rose-100 text-rose-800"
                }`}
              >
                {isWarning
                  ? "Advisory Warning (Can Ignore)"
                  : isLowAuto
                  ? "Low-Priority / Auto-Fixable"
                  : "High-Priority / Governance Gate"}
              </span>
              <span className="text-xs font-mono text-[#5C5C66]">Step {alert.stepNumber}</span>
            </div>
            <h4 className="font-semibold text-sm text-[#1B1B1F] mt-1">{alert.title}</h4>
          </div>
        </div>

        <div className="text-right shrink-0">
          {isResolved ? (
            <span className="inline-flex items-center gap-1 text-xs font-mono font-medium text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded">
              <CheckCircle className="w-3.5 h-3.5" />
              {alert.status === "warning_ignored"
                ? "Warning Acknowledged"
                : alert.status === "auto_resolved"
                ? "Auto-Resolved"
                : "HITL Signed Off"}
            </span>
          ) : (
            <span
              className={`text-xs font-mono px-2 py-0.5 rounded font-medium ${
                isWarning ? "text-amber-800 bg-amber-100" : "text-rose-700 bg-rose-100"
              }`}
            >
              {isWarning ? "Review or Ignore" : "Open Action Required"}
            </span>
          )}
        </div>
      </div>

      {/* High-visibility structured error breakdown */}
      {!isWarning && !isLowAuto && (
        <div className="mb-3 text-xs bg-rose-50 p-3.5 rounded-lg border border-rose-300 space-y-2">
          <div className="font-bold text-rose-900 uppercase tracking-wider text-[10px] flex items-center gap-1.5 pb-1 border-b border-rose-200">
            <ShieldAlert className="w-4 h-4 text-rose-600" />
            <span>Root-Cause Error Diagnostic &amp; Impact Analysis</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-[11px]">
            <div className="bg-white/80 p-2 rounded border border-rose-200">
              <span className="font-bold text-rose-800 uppercase tracking-wider text-[9px] block">
                (1) Where It Failed
              </span>
              <span className="font-semibold text-rose-950 block mt-0.5">
                Stage 2 • Step {alert.stepNumber} Gate
              </span>
            </div>

            <div className="bg-white/80 p-2 rounded border border-rose-200">
              <span className="font-bold text-rose-800 uppercase tracking-wider text-[9px] block">
                (2) What Was The Issue
              </span>
              <span className="text-slate-800 block mt-0.5 font-medium leading-tight">
                {alert.title}
              </span>
            </div>
          </div>

          <div className="bg-white/80 p-2 rounded border border-rose-200 text-[11px]">
            <span className="font-bold text-rose-800 uppercase tracking-wider text-[9px] block">
              (3) Impact of Error on Pipeline
            </span>
            <p className="text-rose-950 font-medium leading-relaxed mt-0.5">
              {alert.whatCanBeDone}
            </p>
          </div>

          <div className="bg-white/80 p-2 rounded border border-rose-200 text-[11px]">
            <span className="font-bold text-rose-800 uppercase tracking-wider text-[9px] block">
              (4) Plan to Fix It (Remediation Parts)
            </span>
            <p className="text-slate-800 font-mono text-[10px] leading-relaxed mt-0.5">
              {alert.planText}
            </p>
          </div>
        </div>
      )}

      {/* Structured Section A: What happened & What can be done */}
      <div className="mb-3 text-xs bg-[#F7F6F3] p-3 rounded border border-[#E4E2DC]">
        <div className="font-semibold text-[#5C5C66] uppercase tracking-wider text-[10px] mb-1">
          (a) What Happened & Recommended Action
        </div>
        <p className="text-[#1B1B1F] leading-relaxed">{alert.whatCanBeDone}</p>
      </div>

      {/* Structured Section B: Proposed Remediation Plan */}
      <div className="mb-3 text-xs bg-white p-3 rounded border border-[#E4E2DC]">
        <div className="font-semibold text-[#5C5C66] uppercase tracking-wider text-[10px] mb-1">
          (b) Proposed Remediation Plan
        </div>
        <p className="text-[#3E3E47] font-mono leading-relaxed">{alert.planText}</p>
      </div>

      {/* Structured Section C: Interactive Action Checklist */}
      {checklist.length > 0 && (
        <div className="mb-4 text-xs">
          <div className="font-semibold text-[#5C5C66] uppercase tracking-wider text-[10px] mb-1.5">
            (c) Interactive Action Checklist
          </div>
          <div className="space-y-1.5 bg-[#FAF9F6] p-2.5 rounded border border-[#E4E2DC]">
            {checklist.map((item, idx) => (
              <label
                key={item.id || idx}
                className={`flex items-center gap-2 cursor-pointer text-xs ${
                  item.checked ? "text-[#5C5C66] line-through" : "text-[#1B1B1F]"
                }`}
                onClick={() => toggleItem(idx)}
              >
                {item.checked ? (
                  <CheckSquare className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                ) : (
                  <Square className="w-3.5 h-3.5 text-[#5C5C66] shrink-0" />
                )}
                <span>{item.label}</span>
              </label>
            ))}
          </div>
        </div>
      )}

      {/* Resolved Evidence Signature Footer */}
      {isResolved && alert.approvedBy && (
        <div className="text-xs font-mono text-emerald-800 bg-emerald-50 border border-emerald-200 rounded p-2 flex items-center justify-between">
          <span className="flex items-center gap-1.5">
            <CheckCircle className="w-3.5 h-3.5 text-emerald-600" />
            <span>Recorded by: {alert.approvedBy}</span>
          </span>
          <span className="flex items-center gap-1 text-[#5C5C66]">
            <Clock className="w-3 h-3" />
            <span>{alert.approvedAt || "2026-10-30T02:11:00Z"}</span>
          </span>
        </div>
      )}

      {/* Action Buttons */}
      {!isResolved && (
        <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#E4E2DC]">
          {isWarning ? (
            <>
              {onAutoFix && (
                <button
                  type="button"
                  disabled={isProcessing}
                  onClick={handleAutoFix}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-[#6D28D9] hover:bg-[#5B21B6] text-white rounded transition-colors disabled:opacity-50"
                >
                  <Wrench className="w-3.5 h-3.5" />
                  <span>{isProcessing ? "Fixing..." : "Auto-Align SLA"}</span>
                </button>
              )}
              {onHitlApprove && (
                <button
                  type="button"
                  disabled={isProcessing}
                  onClick={handleHitlApprove}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white rounded transition-colors shadow-xs"
                  title="Approve operational exception and continue pipeline execution"
                >
                  <CheckCircle className="w-3.5 h-3.5" />
                  <span>{isProcessing ? "Approving..." : "Approve & Continue"}</span>
                </button>
              )}
              <button
                type="button"
                disabled={isProcessing}
                onClick={handleIgnoreWarning}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-amber-600 hover:bg-amber-700 text-white rounded transition-colors shadow-xs"
                title="Acknowledge warning and proceed without blocking pipeline"
              >
                <CheckCircle className="w-3.5 h-3.5" />
                <span>{isProcessing ? "Acknowledging..." : "Acknowledge & Ignore Warning"}</span>
              </button>
            </>
          ) : isLowAuto ? (
            <button
              type="button"
              disabled={isProcessing}
              onClick={handleAutoFix}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-[#6D28D9] hover:bg-[#5B21B6] text-white rounded transition-colors disabled:opacity-50"
            >
              <Wrench className="w-3.5 h-3.5" />
              <span>{isProcessing ? "Auto-Resolving..." : "Trigger Agent Auto-Fix"}</span>
            </button>
          ) : (
            <button
              type="button"
              disabled={isProcessing || !allChecked}
              onClick={handleHitlApprove}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-[#15803D] hover:bg-[#166534] text-white rounded transition-colors disabled:opacity-40 disabled:cursor-not-allowed shadow-xs"
              title={!allChecked ? "Complete all checklist items before signing off" : "Log human approval"}
            >
              <CheckCircle className="w-3.5 h-3.5" />
              <span>{isProcessing ? "Recording Sign-Off..." : "Approve & Sign Off (HITL Gate)"}</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
}

