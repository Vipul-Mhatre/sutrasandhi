"use client";

import React from "react";
import { ShieldCheck, Sparkles, UserCheck, AlertTriangle, Building2 } from "lucide-react";

export type ProvenanceType =
  | "Official RBI"
  | "Synthetic"
  | "AI-proposed"
  | "Human-approved"
  | "Needs review";

interface ProvenanceBadgeProps {
  type: ProvenanceType;
  className?: string;
  size?: "sm" | "md";
}

export function ProvenanceBadge({ type, className = "", size = "sm" }: ProvenanceBadgeProps) {
  const sizeClasses = size === "sm" ? "text-xs px-2 py-0.5" : "text-sm px-2.5 py-1";

  switch (type) {
    case "Official RBI":
      return (
        <span
          className={`inline-flex items-center gap-1 font-medium rounded badge-official ${sizeClasses} ${className}`}
          title="Direct from official Reserve Bank of India published document"
        >
          <ShieldCheck className="w-3.5 h-3.5 text-[#2B3A8C]" />
          <span>Official RBI</span>
        </span>
      );
    case "Synthetic":
      return (
        <span
          className={`inline-flex items-center gap-1 font-medium rounded badge-synthetic ${sizeClasses} ${className}`}
          title="Synthetic test institution benchmark data. Not a real bank's records."
        >
          <Building2 className="w-3.5 h-3.5 text-[#B45309]" />
          <span>Synthetic</span>
        </span>
      );
    case "AI-proposed":
      return (
        <span
          className={`inline-flex items-center gap-1 font-medium rounded badge-ai ${sizeClasses} ${className}`}
          title="Proposed by LLM pipeline stage; subject to deterministic verification"
        >
          <Sparkles className="w-3.5 h-3.5 text-[#6D28D9]" />
          <span>AI-proposed</span>
        </span>
      );
    case "Human-approved":
      return (
        <span
          className={`inline-flex items-center gap-1 font-medium rounded badge-human ${sizeClasses} ${className}`}
          title="Reviewed, verified, and signed off by authorized institution personnel"
        >
          <UserCheck className="w-3.5 h-3.5 text-[#15803D]" />
          <span>Human-approved</span>
        </span>
      );
    case "Needs review":
    default:
      return (
        <span
          className={`inline-flex items-center gap-1 font-medium rounded badge-review ${sizeClasses} ${className}`}
          title="Verification flag or span mismatch detected; requires human review"
        >
          <AlertTriangle className="w-3.5 h-3.5 text-[#B91C1C]" />
          <span>Needs review</span>
        </span>
      );
  }
}

