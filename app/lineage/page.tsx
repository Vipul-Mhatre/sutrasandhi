"use client";

import React, { useState, useEffect } from "react";
import { GitFork, CheckCircle2 } from "lucide-react";
import { ProvenanceBadge } from "@/src/components/ProvenanceBadge";
import { useApp } from "@/src/components/AppContext";
import { DynamicLineageGraph } from "@/src/components/DynamicGraphs";
import { EvidenceChip } from "@/src/components/EvidenceChip";
import { StatusPill } from "@/src/components/StatusPill";
import { GraphNode, GraphEdge } from "@/src/components/LineageGraph";

export default function LineagePage() {
  const { asOfDate } = useApp();
  const [nodes, setNodes] = useState<GraphNode[]>([]);
  const [edges, setEdges] = useState<GraphEdge[]>([]);
  const [selectedNodeId, setSelectedNodeId] = useState<string>("doc-ecl-2026");
  const [chainData, setChainData] = useState<any>(null);

  // Fetch graph nodes & edges on as-of date change
  useEffect(() => {
    let ignore = false;
    fetch(`/api/lineage?asOf=${asOfDate}`)
      .then((res) => res.json())
      .then((data) => {
        if (!ignore) {
          if (data.nodes) setNodes(data.nodes);
          if (data.edges) setEdges(data.edges);
        }
      })
      .catch(() => {});
    return () => {
      ignore = true;
    };
  }, [asOfDate]);

  // Fetch resolved chain for selected node
  useEffect(() => {
    if (!selectedNodeId) return;
    let ignore = false;
    fetch(`/api/lineage/chain/${selectedNodeId}`)
      .then((res) => res.json())
      .then((data) => {
        if (!ignore) {
          if (data.chain) setChainData(data.chain);
        }
      })
      .catch(() => {});
    return () => {
      ignore = true;
    };
  }, [selectedNodeId]);

  return (
    <div className="space-y-6">
      {/* Title & Summary */}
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

      {/* Interactive Cytoscape Lineage Graph */}
      <DynamicLineageGraph
        nodes={nodes}
        edges={edges}
        onNodeClick={(id) => setSelectedNodeId(id)}
      />

      {/* Multi-Hop Chain Resolution Stepper Drawer */}
      <div className="bg-white border border-[#E4E2DC] rounded-lg p-5 shadow-xs space-y-4">
        <div className="flex items-center justify-between border-b border-[#E4E2DC] pb-3">
          <div className="flex items-center gap-2">
            <GitFork className="w-4 h-4 text-[#2B3A8C]" />
            <h3 className="font-semibold text-sm text-[#1B1B1F]">
              Multi-Hop Lineage Resolution: <strong className="text-[#2B3A8C] font-mono">{selectedNodeId}</strong>
            </h3>
          </div>
          {chainData?.savingsClauseFound && (
            <span className="text-xs font-mono text-emerald-800 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
              <span>Savings Clause Verified</span>
            </span>
          )}
        </div>

        {!chainData || chainData.hops.length === 0 ? (
          <div className="p-4 text-center text-xs text-[#5C5C66] italic">
            This instrument is an independent root node or has no outward modification references.
          </div>
        ) : (
          <div className="space-y-3">
            <div className="text-xs font-semibold text-[#5C5C66] uppercase tracking-wider">
              Ordered Modification Hops ({chainData.totalHops})
            </div>

            <div className="space-y-3">
              {chainData.hops.map((hop: any, idx: number) => (
                <div key={idx} className="p-4 bg-[#FAF9F6] border border-[#E4E2DC] rounded-md space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-mono px-2 py-0.5 rounded bg-[#EEF2FF] text-[#2B3A8C] font-bold">
                        Hop {hop.hopNumber}
                      </span>
                      <span className="text-xs font-mono font-bold uppercase text-[#DC2626]">
                        {hop.relType}
                      </span>
                      <span className="text-xs font-semibold text-[#1B1B1F]">{hop.targetRef}</span>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="text-xs font-mono text-[#5C5C66]">
                        Effective: {hop.effectiveDate || "Immediate"}
                      </span>
                      <StatusPill status={asOfDate >= (hop.effectiveDate || "2000-01-01") ? "in_force" : "not_yet_effective"} />
                    </div>
                  </div>

                  <div className="text-xs font-serif leading-relaxed text-[#1B1B1F] bg-white p-3 rounded border border-[#E4E2DC]">
                    &ldquo;{hop.evidenceSpan}&rdquo;
                  </div>

                  {hop.savingsClauseSpan && (
                    <div className="text-xs font-mono bg-emerald-50/60 border border-emerald-200 text-emerald-900 p-2.5 rounded">
                      <span className="font-bold text-emerald-800">Savings Clause: </span>
                      <span>&ldquo;{hop.savingsClauseSpan}&rdquo;</span>
                    </div>
                  )}

                  <div className="pt-2 flex items-center justify-between border-t border-[#E4E2DC] text-xs">
                    <EvidenceChip rbiRef={hop.sourceRef} paraRef="Repeal & Savings Clause" quotedSpan={hop.evidenceSpan} />
                    <span className="text-[11px] font-mono text-[#5C5C66]">
                      Target Document: {hop.targetTitle || hop.targetRef}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
