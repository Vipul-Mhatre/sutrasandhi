"use client";

import React from "react";
import { CheckCircle2, Clock, AlertCircle, Ban, RefreshCw } from "lucide-react";

export type StatusType =
  | "in_force"
  | "not_yet_effective"
  | "repealed"
  | "replaced"
  | "effective_date_unresolved"
  | "approved"
  | "in_review"
  | "needs_review"
  | "closed"
  | "draft";

interface StatusPillProps {
  status: StatusType | string;
  className?: string;
}

export function StatusPill({ status, className = "" }: StatusPillProps) {
  let label = status.replace(/_/g, " ");
  let color = "bg-gray-100 text-gray-700 border-gray-300";
  let icon = <Clock className="w-3 h-3" />;

  switch (status) {
    case "in_force":
      label = "In Force";
      color = "bg-emerald-50 text-emerald-800 border-emerald-300 font-semibold";
      icon = <CheckCircle2 className="w-3 h-3 text-emerald-600" />;
      break;
    case "not_yet_effective":
      label = "Not Yet In Force";
      color = "bg-blue-50 text-blue-800 border-blue-300";
      icon = <Clock className="w-3 h-3 text-blue-600" />;
      break;
    case "repealed":
      label = "Repealed";
      color = "bg-rose-50 text-rose-800 border-rose-300 line-through opacity-85";
      icon = <Ban className="w-3 h-3 text-rose-600" />;
      break;
    case "replaced":
      label = "Replaced / Superseded";
      color = "bg-amber-50 text-amber-800 border-amber-300";
      icon = <RefreshCw className="w-3 h-3 text-amber-600" />;
      break;
    case "effective_date_unresolved":
      label = "Effective Date Unresolved";
      color = "bg-rose-50 text-rose-800 border-rose-300";
      icon = <AlertCircle className="w-3 h-3 text-rose-600" />;
      break;
    case "approved":
      label = "Approved (HITL)";
      color = "bg-emerald-50 text-emerald-800 border-emerald-300 font-semibold";
      icon = <CheckCircle2 className="w-3 h-3 text-emerald-600" />;
      break;
    case "needs_review":
      label = "Needs Review";
      color = "bg-rose-50 text-rose-800 border-rose-300 font-medium";
      icon = <AlertCircle className="w-3 h-3 text-rose-600" />;
      break;
    default:
      label = status.charAt(0).toUpperCase() + status.slice(1);
      break;
  }

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-mono border ${color} ${className}`}
    >
      {icon}
      <span>{label}</span>
    </span>
  );
}

