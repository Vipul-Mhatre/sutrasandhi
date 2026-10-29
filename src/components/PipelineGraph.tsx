"use client";

import React, { useEffect, useRef } from "react";
import cytoscape, { Core } from "cytoscape";
import dagre from "cytoscape-dagre";

let isDagreRegistered = false;
if (typeof window !== "undefined" && !isDagreRegistered) {
  try {
    cytoscape.use(dagre);
    isDagreRegistered = true;
  } catch {}
}

export type StageStatus = "idle" | "running" | "verified" | "warning" | "error";

export interface PipelineStageNode {
  id: string;
  stepNumber: number;
  label: string;
  stageName: string;
  status: StageStatus;
  executionMode?: "sequential" | "parallel";
  latencyMs?: number;
  itemCount?: number;
}

interface PipelineGraphProps {
  stages?: PipelineStageNode[];
  onSelectStage?: (stageId: string) => void;
  className?: string;
}

const DEFAULT_STAGES: PipelineStageNode[] = [
  { id: "step-1", stepNumber: 1, stageName: "STAGE 1", label: "Step 1: Watcher & Ingest", status: "verified", executionMode: "sequential", latencyMs: 240, itemCount: 8 },
  { id: "step-2", stepNumber: 2, stageName: "STAGE 2 (Parallel)", label: "Step 2: Summary, TF-IDF & Diff", status: "verified", executionMode: "parallel", latencyMs: 820, itemCount: 24 },
  { id: "step-3", stepNumber: 3, stageName: "STAGE 2 (Parallel)", label: "Step 3: Applicability Check", status: "verified", executionMode: "parallel", latencyMs: 310, itemCount: 5 },
  { id: "step-4a", stepNumber: 4, stageName: "STAGE 3A (Policy)", label: "Step 4a: Policy Impact & Redline", status: "verified", executionMode: "parallel", latencyMs: 450, itemCount: 7 },
  { id: "step-4b", stepNumber: 4, stageName: "STAGE 3B (Process)", label: "Step 4b: SOP & Ops Impact", status: "warning", executionMode: "parallel", latencyMs: 420, itemCount: 6 },
  { id: "step-4c", stepNumber: 4, stageName: "STAGE 3C (System)", label: "Step 4c: Module & Schema Impact", status: "verified", executionMode: "parallel", latencyMs: 380, itemCount: 4 },
  { id: "step-7b", stepNumber: 7, stageName: "STAGE 4 (HITL Gate)", label: "Step 7b: HITL Approval Sign-Off", status: "verified", executionMode: "sequential", latencyMs: 0 },
  { id: "step-8", stepNumber: 8, stageName: "STAGE 4 (Closure)", label: "Step 8: Evidence & Audit Closure", status: "verified", executionMode: "sequential", latencyMs: 120, itemCount: 12 },
];

export default function PipelineGraph({
  stages = DEFAULT_STAGES,
  onSelectStage,
  className = "",
}: PipelineGraphProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const cyRef = useRef<Core | null>(null);

  useEffect(() => {
    if (!containerRef.current) return;

    // Define edges representing the 4-Stage Parallel DAG
    const edges = [
      { id: "e1", source: "step-1", target: "step-2" },
      { id: "e2", source: "step-1", target: "step-3" },
      { id: "e3", source: "step-2", target: "step-4a" },
      { id: "e4", source: "step-2", target: "step-4b" },
      { id: "e5", source: "step-3", target: "step-4c" },
      { id: "e6", source: "step-4a", target: "step-7b" },
      { id: "e7", source: "step-4b", target: "step-7b" },
      { id: "e8", source: "step-4c", target: "step-7b" },
      { id: "e9", source: "step-7b", target: "step-8" },
    ];

    const elements = [
      ...stages.map((s) => ({
        data: {
          id: s.id,
          label: `${s.label}\n[${s.status.toUpperCase()}]`,
          status: s.status,
          stepNumber: s.stepNumber,
          stageName: s.stageName,
        },
      })),
      ...edges.map((e) => ({
        data: {
          id: e.id,
          source: e.source,
          target: e.target,
        },
      })),
    ];

    const cy = cytoscape({
      container: containerRef.current,
      elements,
      boxSelectionEnabled: false,
      style: [
        {
          selector: "node",
          style: {
            content: "data(label)",
            "text-valign": "center",
            "text-halign": "center",
            "font-family": "Inter, sans-serif",
            "font-size": "11px",
            "font-weight": 600,
            "text-wrap": "wrap",
            "text-max-width": "160px",
            shape: "round-rectangle",
            width: 190,
            height: 64,
            padding: "8px",
            "border-width": 2,
          },
        },
        // slate = idle
        {
          selector: "node[status = 'idle']",
          style: {
            "background-color": "#F8FAFC",
            "border-color": "#94A3B8",
            color: "#475569",
          },
        },
        // blue = running
        {
          selector: "node[status = 'running']",
          style: {
            "background-color": "#EFF6FF",
            "border-color": "#3B82F6",
            color: "#1E40AF",
          },
        },
        // emerald = verified pass
        {
          selector: "node[status = 'verified']",
          style: {
            "background-color": "#ECFDF5",
            "border-color": "#10B981",
            color: "#065F46",
          },
        },
        // amber = warning / low-priority alert
        {
          selector: "node[status = 'warning']",
          style: {
            "background-color": "#FFFBEB",
            "border-color": "#F59E0B",
            color: "#92400E",
          },
        },
        // crimson = error / needs human review
        {
          selector: "node[status = 'error']",
          style: {
            "background-color": "#FEF2F2",
            "border-color": "#EF4444",
            color: "#991B1B",
          },
        },
        {
          selector: "edge",
          style: {
            width: 2,
            "line-color": "#94A3B8",
            "target-arrow-color": "#94A3B8",
            "target-arrow-shape": "triangle",
            "curve-style": "bezier",
          },
        },
      ],
      layout: {
        name: "dagre",
        rankDir: "LR",
        nodeSep: 45,
        rankSep: 80,
      } as unknown as cytoscape.LayoutOptions,
    });

    cy.on("tap", "node", (evt) => {
      if (onSelectStage) onSelectStage(evt.target.id());
    });

    cyRef.current = cy;

    return () => {
      cy.destroy();
    };
  }, [stages, onSelectStage]);

  return (
    <div className={`relative w-full h-[460px] border border-[#E4E2DC] rounded-lg bg-[#FAF9F6] ${className}`}>
      <div ref={containerRef} className="w-full h-full" />
    </div>
  );
}
