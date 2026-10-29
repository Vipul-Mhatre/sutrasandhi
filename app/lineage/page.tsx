"use client";

import React from "react";
import { GitFork } from "lucide-react";
import { ProvenanceBadge } from "@/src/components/ProvenanceBadge";
import { useApp } from "@/src/components/AppContext";
import { DynamicLineageGraph } from "@/src/components/DynamicGraphs";
import { EvidenceChip } from "@/src/components/EvidenceChip";
import { GraphNode, GraphEdge } from "@/src/components/LineageGraph";

export default function LineagePage() {
  const { asOfDate } = useApp();

  // Dynamic status based on As-of Date
  const is2026Effective = asOfDate >= "2027-04-01";
  const isReliefRepealed = asOfDate >= "2026-07-01";

  const nodes: GraphNode[] = [
    {
      id: "doc-irac-2025",
      label: "2025 IRAC Directions\n(DOR.STR.REC.83)",
      rbiRef: "DOR.STR.REC.83./21.04.048/2025-26",
      effectiveDate: "2025-11-28",
      status: is2026Effective ? "repealed" : "in_force",
    },
    {
      id: "doc-relief-2018",
      label: "2018 Relief Measures\n(DBR.No.BP.BC.108)",
      rbiRef: "DBR.No.BP.BC.108/21.04.048/2017-18",
      effectiveDate: "2018-06-06",
      status: isReliefRepealed ? "repealed" : "in_force",
    },
    {
      id: "doc-relief-repeal-2026",
      label: "2026 Relief Repeal\n(RBI/2026-27/76)",
      rbiRef: "RBI/2026-27/76",
      effectiveDate: "2026-07-01",
      status: isReliefRepealed ? "in_force" : "not_yet_effective",
    },
    {
      id: "doc-ecl-2026",
      label: "2026 ECL Final Directions\n(RBI/DOR/2026-27/36)",
      rbiRef: "RBI/DOR/2026-27/36",
      effectiveDate: "2027-04-01",
      status: is2026Effective ? "in_force" : "not_yet_effective",
    },
  ];

  const edges: GraphEdge[] = [
    {
      id: "edge-repeal-irac",
      source: "doc-ecl-2026",
      target: "doc-irac-2025",
      label: "repeals",
      verified: true,
    },
    {
      id: "edge-replaces-irac",
      source: "doc-ecl-2026",
      target: "doc-irac-2025",
      label: "replaces",
      verified: true,
    },
    {
      id: "edge-repeal-relief",
      source: "doc-relief-repeal-2026",
      target: "doc-relief-2018",
      label: "repeals",
      verified: true,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <ProvenanceBadge type="Official RBI" />
            <span className="text-xs font-mono text-[#5C5C66]">As-of Date Evaluation Engine</span>
          </div>
          <h1 className="text-2xl font-bold text-[#1B1B1F]">Multi-Hop Circular Lineage</h1>
          <p className="text-sm text-[#5C5C66] mt-1 font-serif">
            Resolves outward chains across repeal, replace, and amendment directions. Flip the As-Of Date to observe active rule transitions.
          </p>
        </div>

        <div className="text-right">
          <div className="text-xs font-mono text-[#5C5C66]">Active Evaluation As-Of:</div>
          <div className="text-sm font-bold font-mono text-[#2B3A8C]">{asOfDate}</div>
        </div>
      </div>

      {/* Graph Visualizer */}
      <DynamicLineageGraph
        nodes={nodes}
        edges={edges}
      />

      {/* Edge & Selected Node Details Drawer */}
      <div className="bg-white border border-[#E4E2DC] rounded-lg p-5 shadow-xs">
        <div className="flex items-center justify-between border-b border-[#E4E2DC] pb-3 mb-4">
          <div className="flex items-center gap-2">
            <GitFork className="w-4 h-4 text-[#2B3A8C]" />
            <h3 className="font-semibold text-sm text-[#1B1B1F]">
              Verified Multi-Hop Relation Evidence
            </h3>
          </div>
          <ProvenanceBadge type="Official RBI" />
        </div>

        <div className="space-y-3">
          <div className="p-3 bg-[#FAF9F6] border border-[#E4E2DC] rounded-md">
            <div className="flex items-center justify-between mb-1">
              <span className="text-xs font-mono font-bold text-[#DC2626]">REPEALS &amp; REPLACES</span>
              <span className="text-xs font-mono text-[#5C5C66]">Effective from 1 April 2027</span>
            </div>
            <div className="text-xs font-serif leading-relaxed text-[#1B1B1F]">
              &ldquo;These Directions shall repeal the Reserve Bank of India (Commercial Banks – Income Recognition, Asset Classification and Provisioning) Directions, 2025 (DOR.STR.REC.83./21.04.048/2025-26) with effect from April 1, 2027... provided that actions taken or initiated under the repealed directions shall be deemed valid.&rdquo;
            </div>
            <div className="mt-2 flex items-center justify-between pt-2 border-t border-[#E4E2DC]">
              <EvidenceChip rbiRef="RBI/DOR/2026-27/36" paraRef="Chapter I, Section 1(3)" />
              <span className="text-[11px] font-mono text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                Savings Clause Verified
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
