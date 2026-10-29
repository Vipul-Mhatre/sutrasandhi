"use client";

import React, { useState } from "react";
import { AlertTriangle, Wrench, ShieldAlert, CheckSquare, Square, CheckCircle, Clock } from "lucide-react";
import { useApp } from "./AppContext";

export interface PipelineAlert {
  id: string;
  runId?: string;
  stepNumber: number;
  severity: "low_auto" | "high_hitl";
  title: string;
  whatCanBeDone: string;
  planText: string;
  checklist: Array<{ id: string; label: string; checked: boolean }>;
  status: "open" | "auto_resolved" | "hitl_approved" | "rolled_back";
  approvedBy?: string;
  approvedAt?: string;
}

export interface AlertCardProps {
  alert: PipelineAlert;
  onAutoFix?: (alertId: string) => Promise<void> | void;
  onHitlApprove?: (alertId: string, approvedBy: string, role: string) => Promise<void> | void;
  className?: string;
}

export function AlertCard({ alert, onAutoFix, onHitlApprove, className = "" }: AlertCardProps) {
  const { role } = useApp();
  const [checklist, setChecklist] = useState(alert.checklist || []);
  const [isProcessing, setIsProcessing] = useState(false);

  const isLowAuto = alert.severity === "low_auto";
  const isResolved = alert.status === "auto_resolved" || alert.status === "hitl_approved";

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

  return (
    <div
      className={`border rounded-lg p-5 bg-white shadow-xs transition-all ${
        isResolved
          ? "border-emerald-200 bg-emerald-50/20"
          : isLowAuto
          ? "border-amber-200 bg-amber-50/10"
          : "border-rose-300 bg-rose-50/15"
      } ${className}`}
    >
      {/* Alert Header */}
      <div className="flex items-start justify-between gap-3 mb-3">
        <div className="flex items-center gap-2">
          {isResolved ? (
            <CheckCircle className="w-5 h-5 text-emerald-600 shrink-0" />
          ) : isLowAuto ? (
            <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0" />
          ) : (
            <ShieldAlert className="w-5 h-5 text-rose-600 shrink-0" />
          )}
          <div>
            <div className="flex items-center gap-2">
              <span
                className={`text-[11px] font-mono px-2 py-0.5 rounded uppercase font-semibold ${
                  isLowAuto
                    ? "bg-amber-100 text-amber-800"
                    : "bg-rose-100 text-rose-800"
                }`}
              >
                {isLowAuto ? "Low-Priority / Auto-Fixable" : "High-Priority / Governance Gate"}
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
              {alert.status === "auto_resolved" ? "Auto-Resolved" : "HITL Signed Off"}
            </span>
          ) : (
            <span className="text-xs font-mono text-rose-700 bg-rose-100 px-2 py-0.5 rounded font-medium">
              Open Action Required
            </span>
          )}
        </div>
      </div>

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
            <span>Approved by: {alert.approvedBy}</span>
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
          {isLowAuto ? (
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

