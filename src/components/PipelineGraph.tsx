"use client";

import React, { useMemo } from "react";
import {
  Background,
  BackgroundVariant,
  Controls,
  Handle,
  MiniMap,
  Position,
  ReactFlow,
  useNodesState,
  type Edge,
  type Node,
  type NodeProps,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import dagre from "@dagrejs/dagre";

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

const PIPELINE_EDGES: Array<{ source: string; target: string }> = [
  { source: "step-1", target: "step-2" },
  { source: "step-1", target: "step-3" },
  { source: "step-2", target: "step-4a" },
  { source: "step-2", target: "step-4b" },
  { source: "step-3", target: "step-4c" },
  { source: "step-4a", target: "step-7b" },
  { source: "step-4b", target: "step-7b" },
  { source: "step-4c", target: "step-7b" },
  { source: "step-7b", target: "step-8" },
];

// Same palette as the previous Cytoscape theme
const STATUS_STYLES: Record<
  StageStatus,
  { bg: string; border: string; text: string; badge: string; dot: string }
> = {
  idle: { bg: "#F8FAFC", border: "#94A3B8", text: "#475569", badge: "#F1F5F9", dot: "#94A3B8" },
  running: { bg: "#EFF6FF", border: "#3B82F6", text: "#1E40AF", badge: "#DBEAFE", dot: "#3B82F6" },
  verified: { bg: "#ECFDF5", border: "#10B981", text: "#065F46", badge: "#D1FAE5", dot: "#10B981" },
  warning: { bg: "#FFFBEB", border: "#F59E0B", text: "#92400E", badge: "#FEF3C7", dot: "#F59E0B" },
  error: { bg: "#FEF2F2", border: "#EF4444", text: "#991B1B", badge: "#FEE2E2", dot: "#EF4444" },
};

const NODE_WIDTH = 216;
const NODE_HEIGHT = 86;

type StageNodeData = {
  stage: PipelineStageNode;
  selected?: boolean;
};

function StageNode({ data }: NodeProps<Node<StageNodeData>>) {
  const { stage, selected } = data;
  const s = STATUS_STYLES[stage.status] ?? STATUS_STYLES.idle;
  const isRunning = stage.status === "running";

  return (
    <div
      className="relative flex h-full w-full cursor-pointer flex-col justify-between rounded-lg px-3 py-2 transition-shadow"
      style={{
        background: `linear-gradient(180deg, #FFFFFF 0%, ${s.bg} 100%)`,
        border: `2px solid ${selected ? "#1E293B" : s.border}`,
        boxShadow: selected
          ? "0 4px 14px rgba(30, 41, 59, 0.18)"
          : "0 1px 3px rgba(30, 41, 59, 0.08)",
      }}
    >
      {/* status dot + step number */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <span
            className={`inline-block h-2 w-2 shrink-0 rounded-full ${isRunning ? "animate-pulse" : ""}`}
            style={{ backgroundColor: s.dot }}
          />
          <span
            className="truncate font-mono text-[9px] font-semibold tracking-wider uppercase"
            style={{ color: s.text }}
          >
            {stage.stageName}
          </span>
        </div>
        <span
          className="shrink-0 rounded px-1 py-0.5 font-mono text-[9px] font-semibold"
          style={{ backgroundColor: s.badge, color: s.text }}
        >
          {stage.status.toUpperCase()}
        </span>
      </div>

      {/* label */}
      <div
        className="text-[11.5px] font-semibold leading-snug text-[#1F2937]"
        style={{ display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden" }}
      >
        {stage.label}
      </div>

      {/* meta row */}
      <div className="flex items-center gap-2 font-mono text-[9px]" style={{ color: s.text }}>
        <span className="rounded bg-white/70 px-1 py-0.5 border" style={{ borderColor: s.border + "55" }}>
          {stage.executionMode ?? "sequential"}
        </span>
        {stage.latencyMs !== undefined && (
          <span>{stage.latencyMs}ms</span>
        )}
        {stage.itemCount !== undefined && (
          <span>{stage.itemCount} items</span>
        )}
      </div>

      {/* invisible handles */}
      <Handle type="target" position={Position.Left} className="!opacity-0 !w-2 !h-2" />
      <Handle type="source" position={Position.Right} className="!opacity-0 !w-2 !h-2" />
    </div>
  );
}

const nodeTypes = { stageNode: StageNode };

function layoutStages(stages: PipelineStageNode[]): Map<string, { x: number; y: number }> {
  const g = new dagre.graphlib.Graph();
  g.setGraph({ rankdir: "LR", nodesep: 48, ranksep: 90, marginx: 24, marginy: 24 });
  g.setDefaultEdgeLabel(() => ({}));

  for (const s of stages) {
    g.setNode(s.id, { width: NODE_WIDTH, height: NODE_HEIGHT });
  }
  for (const e of PIPELINE_EDGES) {
    if (g.hasNode(e.source) && g.hasNode(e.target)) g.setEdge(e.source, e.target);
  }

  dagre.layout(g);

  const positions = new Map<string, { x: number; y: number }>();
  for (const s of stages) {
    const n = g.node(s.id);
    if (n) {
      positions.set(s.id, {
        x: n.x - NODE_WIDTH / 2,
        y: n.y - NODE_HEIGHT / 2,
      });
    }
  }
  return positions;
}

export default function PipelineGraph({
  stages = DEFAULT_STAGES,
  onSelectStage,
  className = "",
}: PipelineGraphProps) {
  const nodes: Node<StageNodeData>[] = useMemo(() => {
    const positions = layoutStages(stages);
    const selected = stages.find((s) => s.status === "running") || null;

    return stages.map((s) => ({
      id: s.id,
      type: "stageNode",
      data: { stage: s, selected: selected ? s.id === selected.id : false },
      position: positions.get(s.id) ?? { x: 0, y: 0 },
      selectable: true,
    }));
  }, [stages]);

  const [flowNodes, setFlowNodes, onNodesChange] = useNodesState<Node<StageNodeData>>(
    [] as Node<StageNodeData>[]
  );

  React.useEffect(() => {
    setFlowNodes(nodes);
  }, [nodes, setFlowNodes]);

  const edges: Edge[] = useMemo(
    () =>
      PIPELINE_EDGES.filter(
        (e) => stages.some((s) => s.id === e.source) && stages.some((s) => s.id === e.target)
      ).map((e, i) => {
        const source = stages.find((s) => s.id === e.source);
        const isFlowing = source?.status === "running";
        return {
          id: `e${i}-${e.source}-${e.target}`,
          source: e.source,
          target: e.target,
          type: "smoothstep",
          animated: isFlowing,
          style: {
            strokeWidth: 2,
            stroke: isFlowing ? "#3B82F6" : "#94A3B8",
          },
          markerEnd: {
            type: "arrowclosed",
            width: 14,
            height: 14,
            color: isFlowing ? "#3B82F6" : "#94A3B8",
          },
        };
      }),
    [stages]
  );

  return (
    <div
      className={`relative w-full h-[460px] overflow-hidden border border-[#E4E2DC] rounded-lg bg-[#FAF9F6] ${className}`}
    >
      <ReactFlow
        nodes={flowNodes}
        onNodesChange={onNodesChange}
        edges={edges}
        nodeTypes={nodeTypes}
        onNodeClick={(_, node) => onSelectStage?.(node.id)}
        nodesConnectable={false}
        fitView
        fitViewOptions={{ padding: 0.15 }}
        minZoom={0.2}
        maxZoom={2}
        proOptions={{ hideAttribution: false }}
        selectionOnDrag
        panOnDrag={[1, 2]}
        zoomOnDoubleClick={false}
        colorMode="light"
      >
        <Background variant={BackgroundVariant.Dots} gap={18} size={1.5} color="#DCD9D0" />
        <Controls showInteractive={false} position="bottom-right" />
        <MiniMap
          pannable
          zoomable
          position="bottom-left"
          maskColor="rgba(250, 249, 246, 0.75)"
          style={{ border: "1px solid #E4E2DC", borderRadius: 6, backgroundColor: "#FAF9F6" }}
          nodeColor={(n) =>
            (STATUS_STYLES[(n.data as StageNodeData)?.stage?.status ?? "idle"] ??
              STATUS_STYLES.idle).border
          }
        />
      </ReactFlow>
    </div>
  );
}
