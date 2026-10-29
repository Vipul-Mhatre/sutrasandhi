"use client";

import React from "react";

export interface ConfidenceIndicatorProps {
  confidence: number | "low" | "medium" | "high";
  className?: string;
}

export function ConfidenceIndicator({ confidence, className = "" }: ConfidenceIndicatorProps) {
  let level: "Low" | "Medium" | "High" = "Medium";
  let scoreText = "";

  if (typeof confidence === "number") {
    scoreText = ` (${Math.round(confidence * 100)}%)`;
    if (confidence >= 0.85) level = "High";
    else if (confidence >= 0.65) level = "Medium";
    else level = "Low";
  } else {
    level = confidence.charAt(0).toUpperCase() + confidence.slice(1) as "Low" | "Medium" | "High";
  }

  const badgeColor =
    level === "High"
      ? "bg-emerald-50 text-emerald-800 border-emerald-200"
      : level === "Medium"
      ? "bg-amber-50 text-amber-800 border-amber-200"
      : "bg-rose-50 text-rose-800 border-rose-200";

  return (
    <span
      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs border font-medium ${badgeColor} ${className}`}
      title="Confidence score as reported by LLM prompt output. Deterministic verification takes precedence."
    >
      <span className="text-[10px] uppercase font-semibold text-[#5C5C66]">model-reported:</span>
      <span>
        {level}
        {scoreText}
      </span>
    </span>
  );
}

