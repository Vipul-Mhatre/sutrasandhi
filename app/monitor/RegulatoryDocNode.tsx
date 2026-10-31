"use client";

import React, { memo } from "react";
import { Handle, Position, type Node, type NodeProps } from "@xyflow/react";
import { FileText, CheckCircle2, History, Calendar, Sparkles } from "lucide-react";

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
  isPredecessor?: boolean;
}

export type RegulatoryDocNodeType = Node<RegulatoryDocNodeData, "regulatoryDocNode">;

function getBadgeStyle(badge: string) {
  const b = badge.toLowerCase();
  if (b.includes("original") || b.includes("v1")) {
    return "bg-slate-100 text-slate-700 border-slate-200";
  }
  if (b.includes("further")) {
    return "bg-emerald-100 text-emerald-800 border-emerald-200";
  }
  if (b.includes("amend")) {
    return "bg-blue-100 text-blue-800 border-blue-200";
  }
  if (b.includes("clarif") || b.includes("repeal")) {
    return "bg-purple-100 text-purple-800 border-purple-200";
  }
  return "bg-slate-100 text-slate-700 border-slate-200";
}

export const RegulatoryDocNode = memo(({ data, selected }: NodeProps<RegulatoryDocNodeType>) => {
  const isSelected = selected || data.isSelected;
  const isPredecessor = data.isPredecessor;

  return (
    <div
      className={`w-52 rounded-xl p-2.5 transition-shadow duration-200 cursor-grab active:cursor-grabbing select-none text-left relative ${
        isSelected
          ? "border-2 border-blue-600 bg-gradient-to-b from-blue-50/80 via-white to-blue-50/40 shadow-md ring-3 ring-blue-500/15"
          : isPredecessor
          ? "border-2 border-amber-500 bg-gradient-to-b from-amber-50/60 to-white shadow-sm ring-2 ring-amber-400/20"
          : "border border-slate-200 bg-white hover:border-slate-300 shadow-2xs hover:shadow-sm"
      }`}
    >
      {/* Target handle at the Top (incoming from predecessor in vertical layout) */}
      <Handle
        type="target"
        position={Position.Top}
        id="target-top"
        className="w-2.5 h-2.5 !bg-[#64748B] !border-2 !border-white transition-transform hover:scale-125"
      />
      {/* Fallback target handle at the Left */}
      <Handle
        type="target"
        position={Position.Left}
        id="target-left"
        className="w-2.5 h-2.5 !bg-[#64748B] !border-2 !border-white opacity-0"
      />

      {/* Top Header: Icon + Version Pill + State Badge */}
      <div className="flex items-center justify-between gap-1 mb-1.5">
        <div className="flex items-center gap-1.5 min-w-0">
          <div
            className={`p-1 rounded-md shrink-0 ${
              isSelected
                ? "bg-blue-600 text-white shadow-2xs"
                : isPredecessor
                ? "bg-amber-600 text-white shadow-2xs"
                : "bg-slate-100 text-slate-600"
            }`}
          >
            <FileText className="w-3 h-3" />
          </div>
          <span className="text-[10px] font-mono font-bold text-slate-600 uppercase tracking-wider">
            {data.versionLabel || "Doc"}
          </span>
        </div>

        {/* State Badge */}
        {isSelected ? (
          <span className="flex items-center gap-1 text-[9px] font-bold text-blue-700 bg-blue-100/90 border border-blue-200 px-1.5 py-0.2 rounded-full shrink-0">
            <CheckCircle2 className="w-2.5 h-2.5 text-blue-600" />
            <span>Target (v_new)</span>
          </span>
        ) : isPredecessor ? (
          <span className="flex items-center gap-1 text-[9px] font-bold text-amber-800 bg-amber-100/90 border border-amber-200 px-1.5 py-0.2 rounded-full shrink-0">
            <History className="w-2.5 h-2.5 text-amber-600" />
            <span>Parent (v_old)</span>
          </span>
        ) : null}
      </div>

      {/* Document Title */}
      <div className="text-[11px] font-bold text-slate-900 leading-snug line-clamp-2 mb-1">
        {data.label}
      </div>

      {/* Reference number */}
      {data.ref && (
        <div className="text-[9.5px] font-mono font-medium text-slate-500 bg-slate-50 border border-slate-200/80 rounded px-1.5 py-0.2 inline-block mb-1.5 max-w-full truncate">
          {data.ref}
        </div>
      )}

      {/* Footer Info: Badge pill + Date */}
      <div className="flex items-center justify-between pt-1.5 border-t border-slate-100 text-[9.5px]">
        <span
          className={`font-semibold px-1.5 py-0.2 rounded-full border shadow-2xs ${getBadgeStyle(
            data.badge || "Original"
          )}`}
        >
          {data.badge || "Original"}
        </span>

        <span className="text-slate-500 flex items-center gap-1 font-mono text-[9px]">
          <Calendar className="w-2.5 h-2.5 text-slate-400" />
          {data.publishedDate || "Jan 2025"}
        </span>
      </div>

      {/* Source handle at the Bottom (outgoing to successor in vertical layout) */}
      <Handle
        type="source"
        position={Position.Bottom}
        id="source-bottom"
        className="w-2.5 h-2.5 !bg-[#64748B] !border-2 !border-white transition-transform hover:scale-125"
      />
      {/* Fallback source handle at the Right */}
      <Handle
        type="source"
        position={Position.Right}
        id="source-right"
        className="w-2.5 h-2.5 !bg-[#64748B] !border-2 !border-white opacity-0"
      />
    </div>
  );
});

RegulatoryDocNode.displayName = "RegulatoryDocNode";
