"use client";

import React, { memo } from "react";
import { Handle, Position, type Node, type NodeProps } from "@xyflow/react";
import { FileText, CheckCircle2 } from "lucide-react";

export interface RegulatoryDocNodeData extends Record<string, unknown> {
  id: string;
  label: string;
  subLabel?: string;
  ref: string;
  publishedDate?: string;
  effectiveDate?: string;
  badge: "Original" | "Amendment" | "Further Amendment" | "Clarification" | string;
  badgeColor?: "gray" | "blue" | "green" | "purple" | "emerald";
  versionLabel?: string;
  isSelected?: boolean;
}

export type RegulatoryDocNodeType = Node<RegulatoryDocNodeData, "regulatoryDocNode">;

function getBadgeStyle(badge: string) {
  const b = badge.toLowerCase();
  if (b.includes("original") || b.includes("v1")) {
    return "bg-slate-100 text-slate-600 border border-slate-200";
  }
  if (b.includes("further")) {
    return "bg-emerald-100 text-emerald-700 border border-emerald-200";
  }
  if (b.includes("amend")) {
    return "bg-blue-100 text-blue-700 border border-blue-200";
  }
  if (b.includes("clarif") || b.includes("repeal")) {
    return "bg-purple-100 text-purple-700 border border-purple-200";
  }
  return "bg-slate-100 text-slate-600 border border-slate-200";
}

export const RegulatoryDocNode = memo(({ data, selected }: NodeProps<RegulatoryDocNodeType>) => {
  const isSelected = selected || data.isSelected;

  return (
    <div
      className={`w-56 bg-white rounded-xl p-3.5 transition-all duration-150 cursor-pointer select-none text-left ${
        isSelected
          ? "border-2 border-blue-600 bg-blue-50/30 shadow-md ring-2 ring-blue-100"
          : "border border-slate-200 hover:border-slate-300 shadow-xs hover:shadow-sm"
      }`}
    >
      {/* Target handle at the Left (incoming from predecessor) */}
      <Handle
        type="target"
        position={Position.Left}
        className="w-2.5 h-2.5 !bg-[#94A3B8] !border-2 !border-white transition-transform hover:scale-125"
      />

      {/* Top Row / Header */}
      <div className="flex items-start gap-2 mb-1.5">
        <div className="mt-0.5 p-1 rounded-md bg-blue-50 text-blue-600 shrink-0">
          <FileText className="w-3.5 h-3.5" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="text-xs font-semibold text-slate-900 line-clamp-2 leading-tight">
            {data.label}
          </div>
          {data.ref && (
            <div className="text-[10px] text-slate-400 font-mono mt-0.5 truncate">
              {data.ref}
            </div>
          )}
        </div>
      </div>

      {/* Middle Row: Muted publication date */}
      <div className="text-[11px] text-slate-500 mb-2">
        Published: {data.publishedDate || "Jan 2025"}
      </div>

      {/* Bottom Row: Tag / Pill Badge */}
      <div className="flex items-center justify-between pt-1 border-t border-slate-100">
        <span
          className={`text-[10px] font-medium px-2 py-0.5 rounded-full ${getBadgeStyle(
            data.badge || "Original"
          )}`}
        >
          {data.badge || "Original"}
        </span>

        {isSelected && (
          <span className="flex items-center gap-1 text-[10px] font-semibold text-blue-600">
            <CheckCircle2 className="w-3 h-3 text-blue-600" />
            <span>Active</span>
          </span>
        )}
      </div>

      {/* Source handle at the Right (outgoing to successor) */}
      <Handle
        type="source"
        position={Position.Right}
        className="w-2.5 h-2.5 !bg-[#94A3B8] !border-2 !border-white transition-transform hover:scale-125"
      />
    </div>
  );
});

RegulatoryDocNode.displayName = "RegulatoryDocNode";
