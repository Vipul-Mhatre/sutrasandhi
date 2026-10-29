"use client";

import React, { useState, useMemo } from "react";
import * as Diff from "diff";
import { Columns2, AlignJustify } from "lucide-react";

export interface SplitDiffProps {
  oldText: string;
  newText: string;
  oldTitle?: string;
  newTitle?: string;
  className?: string;
  defaultMode?: "split" | "unified";
}

export function SplitDiff({
  oldText,
  newText,
  oldTitle = "Previous (v1)",
  newTitle = "Current (v2)",
  className = "",
  defaultMode = "split",
}: SplitDiffProps) {
  const [viewMode, setViewMode] = useState<"split" | "unified">(defaultMode);

  // Compute word-level diff
  const wordDiff = useMemo(() => {
    return Diff.diffWordsWithSpace(oldText || "", newText || "");
  }, [oldText, newText]);

  return (
    <div className={`border border-[#E4E2DC] rounded-lg bg-white overflow-hidden shadow-xs ${className}`}>
      {/* Header bar with Mode Toggles */}
      <div className="flex items-center justify-between px-4 py-2 bg-[#F7F6F3] border-b border-[#E4E2DC]">
        <div className="flex items-center gap-4 text-xs font-mono">
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-xs bg-[#FEE2E2] border border-[#FECACA]" />
            <span className="font-semibold text-[#7F1D1D]">{oldTitle}</span>
          </span>
          <span className="text-[#5C5C66]">&rarr;</span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-xs bg-[#DCFCE7] border border-[#BBF7D0]" />
            <span className="font-semibold text-[#14532D]">{newTitle}</span>
          </span>
        </div>

        <div className="flex items-center gap-1 bg-[#E7E4DC] p-0.5 rounded text-xs">
          <button
            type="button"
            onClick={() => setViewMode("split")}
            className={`flex items-center gap-1 px-2 py-0.5 rounded transition-colors ${
              viewMode === "split"
                ? "bg-white text-[#1B1B1F] font-semibold shadow-xs"
                : "text-[#5C5C66] hover:text-[#1B1B1F]"
            }`}
          >
            <Columns2 className="w-3.5 h-3.5" />
            <span>Split</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode("unified")}
            className={`flex items-center gap-1 px-2 py-0.5 rounded transition-colors ${
              viewMode === "unified"
                ? "bg-white text-[#1B1B1F] font-semibold shadow-xs"
                : "text-[#5C5C66] hover:text-[#1B1B1F]"
            }`}
          >
            <AlignJustify className="w-3.5 h-3.5" />
            <span>Unified</span>
          </button>
        </div>
      </div>

      {/* Diff Content View */}
      {viewMode === "split" ? (
        <div className="grid grid-cols-2 divide-x divide-[#E4E2DC] text-xs font-mono">
          {/* Left Column: Old Text */}
          <div className="p-4 bg-[#FAFAF8] overflow-x-auto min-h-[140px]">
            <div className="text-[11px] font-semibold uppercase text-[#5C5C66] mb-2 tracking-wider">
              {oldTitle}
            </div>
            <div className="whitespace-pre-wrap leading-relaxed font-serif text-sm text-[#1B1B1F]">
              {wordDiff
                .filter((part) => !part.added)
                .map((part, index) => {
                  if (part.removed) {
                    return (
                      <span
                        key={index}
                        className="bg-[#FEE2E2] text-[#7F1D1D] line-through px-0.5 rounded"
                      >
                        {part.value}
                      </span>
                    );
                  }
                  return <span key={index}>{part.value}</span>;
                })}
            </div>
          </div>

          {/* Right Column: New Text */}
          <div className="p-4 bg-white overflow-x-auto min-h-[140px]">
            <div className="text-[11px] font-semibold uppercase text-[#5C5C66] mb-2 tracking-wider">
              {newTitle}
            </div>
            <div className="whitespace-pre-wrap leading-relaxed font-serif text-sm text-[#1B1B1F]">
              {wordDiff
                .filter((part) => !part.removed)
                .map((part, index) => {
                  if (part.added) {
                    return (
                      <span
                        key={index}
                        className="bg-[#DCFCE7] text-[#14532D] font-medium px-0.5 rounded"
                      >
                        {part.value}
                      </span>
                    );
                  }
                  return <span key={index}>{part.value}</span>;
                })}
            </div>
          </div>
        </div>
      ) : (
        /* Unified View */
        <div className="p-4 bg-white overflow-x-auto text-sm font-serif leading-relaxed">
          {wordDiff.map((part, index) => {
            if (part.added) {
              return (
                <span
                  key={index}
                  className="bg-[#DCFCE7] text-[#14532D] font-medium px-0.5 rounded mx-0.5"
                >
                  {part.value}
                </span>
              );
            }
            if (part.removed) {
              return (
                <span
                  key={index}
                  className="bg-[#FEE2E2] text-[#7F1D1D] line-through px-0.5 rounded mx-0.5"
                >
                  {part.value}
                </span>
              );
            }
            return <span key={index}>{part.value}</span>;
          })}
        </div>
      )}
    </div>
  );
}
