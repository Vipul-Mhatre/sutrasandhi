"use client";

import React, { useMemo, useState, useEffect } from "react";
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
import {
  CheckCircle2,
  AlertTriangle,
  AlertOctagon,
  ArrowRight,
  ShieldAlert,
} from "lucide-react";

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
  error?: string;
  errorDetails?: {
    whereFailing: string;
    issue: string;
    impact: string;
    planToFix: string[];
    alertId?: string;
  };
  warning?: string;
  warningDetails?: {
    whatItIs: string;
    requirement?: string;
    alertId?: string;
  };
  isApproving?: boolean;
}

interface PipelineGraphProps {
  stages?: PipelineStageNode[];
  onSelectStage?: (stageId: string) => void;
  onApproveWarning?: (stageId: string) => Promise<void> | void;
  className?: string;
}

const DEFAULT_STAGES: PipelineStageNode[] = [
  { id: "step-1", stepNumber: 1, stageName: "STAGE 1", label: "Step 1: Watcher & Ingest", status: "verified", executionMode: "sequential", latencyMs: 240, itemCount: 8 },
  { id: "step-2", stepNumber: 2, stageName: "STAGE 2 (Parallel)", label: "Step 2: Summary, TF-IDF & Diff", status: "verified", executionMode: "parallel", latencyMs: 820, itemCount: 24 },
  { id: "step-3", stepNumber: 3, stageName: "STAGE 2 (Parallel)", label: "Step 3: Applicability Check", status: "verified", executionMode: "parallel", latencyMs: 310, itemCount: 5 },
  { id: "step-4a", stepNumber: 4, stageName: "STAGE 3A (Policy)", label: "Step 4a: Policy Impact & Redline", status: "verified", executionMode: "parallel", latencyMs: 450, itemCount: 7 },
  { id: "step-4b", stepNumber: 4, stageName: "STAGE 3B (Process)", label: "Step 4b: SOP & Ops Impact", status: "warning", executionMode: "parallel", latencyMs: 420, itemCount: 6, warning: "Non-standard 3-calendar-day notification SLA window requires human compliance approval before continuing" },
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

const STATUS_STYLES: Record<
  StageStatus,
  { bg: string; border: string; text: string; badge: string; dot: string; glow: string }
> = {
  idle: {
    bg: "#F8FAFC",
    border: "#94A3B8",
    text: "#475569",
    badge: "#F1F5F9",
    dot: "#94A3B8",
    glow: "rgba(148, 163, 184, 0.2)",
  },
  running: {
    bg: "#EFF6FF",
    border: "#3B82F6",
    text: "#1E40AF",
    badge: "#DBEAFE",
    dot: "#3B82F6",
    glow: "rgba(59, 130, 246, 0.35)",
  },
  verified: {
    bg: "#ECFDF5",
    border: "#10B981",
    text: "#065F46",
    badge: "#D1FAE5",
    dot: "#10B981",
    glow: "rgba(16, 185, 129, 0.35)",
  },
  warning: {
    bg: "#FFFBEB",
    border: "#F59E0B",
    text: "#92400E",
    badge: "#FEF3C7",
    dot: "#F59E0B",
    glow: "rgba(245, 158, 11, 0.35)",
  },
  error: {
    bg: "#FEF2F2",
    border: "#EF4444",
    text: "#991B1B",
    badge: "#FEE2E2",
    dot: "#EF4444",
    glow: "rgba(239, 68, 68, 0.35)",
  },
};

function getNodeDimensions(stage: PipelineStageNode) {
  if (stage.status === "error") {
    return { width: 340, height: 285 };
  }
  if (stage.status === "warning") {
    return { width: 280, height: 195 };
  }
  return { width: 230, height: 108 };
}

type StageNodeData = {
  stage: PipelineStageNode;
  selected?: boolean;
  pulsing?: boolean;
  visited?: boolean;
  onApprove?: (stageId: string) => Promise<void> | void;
  isApproving?: boolean;
};

function StageNode({ data }: NodeProps<Node<StageNodeData>>) {
  const { stage, selected, pulsing, visited, onApprove, isApproving } = data;
  const s = STATUS_STYLES[stage.status] ?? STATUS_STYLES.idle;
  const isRunning = stage.status === "running";
  const isWarning = stage.status === "warning";
  const isError = stage.status === "error";
  const isVerified = stage.status === "verified";
  const isIdle = stage.status === "idle";

  const { width: nodeW, height: nodeH } = getNodeDimensions(stage);

  return (
    <div
      className="relative flex flex-col justify-between rounded-xl px-3.5 py-2.5 transition-all duration-300 group hover:shadow-md"
      style={{
        width: `${nodeW}px`,
        minHeight: `${nodeH}px`,
        background: isVerified
          ? "linear-gradient(180deg, #FFFFFF 0%, #ECFDF5 100%)"
          : isWarning
          ? "linear-gradient(180deg, #FFFFFF 0%, #FFFBEB 100%)"
          : isError
          ? "linear-gradient(180deg, #FFFFFF 0%, #FEF2F2 100%)"
          : `linear-gradient(180deg, #FFFFFF 0%, ${s.bg} 100%)`,
        border: `2px solid ${
          selected
            ? "#1E293B"
            : isVerified
            ? "#10B981"
            : isWarning
            ? "#F59E0B"
            : isError
            ? "#EF4444"
            : s.border
        }`,
        boxShadow: isVerified
          ? "0 0 0 1px #10B981, 0 4px 14px rgba(16, 185, 129, 0.16)"
          : pulsing
          ? `0 0 0 5px ${s.glow}, 0 6px 18px rgba(30, 41, 59, 0.16)`
          : selected
          ? `0 0 0 3px rgba(30, 41, 59, 0.2), 0 4px 14px rgba(30, 41, 59, 0.18)`
          : isWarning
          ? `0 0 0 2px rgba(245, 158, 11, 0.25), 0 4px 12px rgba(245, 158, 11, 0.15)`
          : isError
          ? `0 0 0 2px rgba(239, 68, 68, 0.25), 0 4px 12px rgba(239, 68, 68, 0.15)`
          : visited
          ? "0 1px 4px rgba(30, 41, 59, 0.08)"
          : "0 1px 2px rgba(30, 41, 59, 0.04)",
        transform: pulsing ? "scale(1.025)" : selected ? "scale(1.015)" : "scale(1)",
      }}
    >
      {/* Top Header: stage category + status badge */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <span className="relative flex h-2.5 w-2.5 shrink-0">
            {(isRunning || isWarning || pulsing || isVerified) && (
              <span
                className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-60 ${
                  isVerified ? "bg-emerald-400" : isWarning ? "bg-amber-400" : isError ? "bg-rose-400" : "bg-blue-400"
                }`}
              />
            )}
            <span
              className="relative inline-flex rounded-full h-2.5 w-2.5"
              style={{
                backgroundColor: isVerified
                  ? "#10B981"
                  : isWarning
                  ? "#F59E0B"
                  : isError
                  ? "#EF4444"
                  : s.dot,
              }}
            />
          </span>
          <span
            className="truncate font-mono text-[9.5px] font-bold tracking-wider uppercase"
            style={{
              color: isVerified
                ? "#065F46"
                : isWarning
                ? "#92400E"
                : isError
                ? "#991B1B"
                : s.text,
            }}
          >
            {stage.stageName}
          </span>
        </div>

        <span
          className={`shrink-0 rounded-md px-1.5 py-0.5 font-mono text-[9px] font-bold flex items-center gap-1 transition-transform ${
            isWarning || isError ? "animate-pulse" : ""
          }`}
          style={{
            backgroundColor: isVerified
              ? "#D1FAE5"
              : isWarning
              ? "#FEF3C7"
              : isError
              ? "#FEE2E2"
              : s.badge,
            color: isVerified
              ? "#065F46"
              : isWarning
              ? "#92400E"
              : isError
              ? "#991B1B"
              : s.text,
          }}
        >
          {isVerified && <CheckCircle2 className="w-3 h-3 text-emerald-600 inline" />}
          {isVerified
            ? "VERIFIED PASS"
            : isWarning
            ? "PAUSED (WARNING)"
            : isError
            ? "HALTED (ERROR)"
            : isIdle
            ? "WAITING"
            : stage.status.toUpperCase()}
        </span>
      </div>

      {/* Stage Label */}
      <div
        className={`text-[12px] font-bold leading-tight transition-colors ${
          isVerified ? "text-emerald-950 font-extrabold" : "text-slate-900 group-hover:text-blue-900"
        }`}
      >
        {stage.label}
      </div>

      {/* Detailed Warning Card with Human Approval Button */}
      {isWarning && (
        <div className="my-1.5 space-y-1.5">
          <div className="rounded-lg bg-amber-50 border border-amber-300 p-2 text-amber-950 text-[10px] leading-snug">
            <div className="font-bold flex items-center gap-1 text-amber-900 mb-0.5">
              <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
              <span>What the warning was:</span>
            </div>
            <p className="font-medium text-amber-950 text-[9.5px]">
              {stage.warningDetails?.whatItIs || stage.warning || "Non-standard 3-calendar-day notification SLA window requires human compliance approval before continuing"}
            </p>
          </div>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onApprove?.(stage.id);
            }}
            disabled={isApproving}
            className="w-full flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white font-bold text-[10.5px] shadow-sm transition-all cursor-pointer disabled:opacity-50"
            title="Approve operational warning and resume DAG flow"
          >
            <CheckCircle2 className="w-3.5 h-3.5 text-white shrink-0" />
            <span>{isApproving ? "Approving & Resuming..." : "Approve & Continue Flow"}</span>
          </button>
        </div>
      )}

      {/* Structured Error Card: Where, What, Impact, Plan to Fix */}
      {isError && (
        <div className="my-1.5 rounded-lg bg-rose-50/90 border border-rose-300 p-2.5 text-[9.5px] text-rose-950 space-y-1.5">
          <div>
            <span className="font-bold uppercase tracking-wider text-[8.5px] text-rose-700 block">
              Where It Failed:
            </span>
            <span className="font-bold text-rose-950 leading-tight block">
              {stage.errorDetails?.whereFailing || `${stage.stageName}: ${stage.label}`}
            </span>
          </div>

          <div>
            <span className="font-bold uppercase tracking-wider text-[8.5px] text-rose-700 block">
              What Was The Issue:
            </span>
            <span className="text-slate-800 leading-tight block font-medium">
              {stage.errorDetails?.issue || stage.error || "Statutory authority reference corrupted / gazette mismatch"}
            </span>
          </div>

          <div>
            <span className="font-bold uppercase tracking-wider text-[8.5px] text-rose-700 block">
              Impact of Error:
            </span>
            <span className="text-slate-800 leading-tight block font-medium">
              {stage.errorDetails?.impact || "Downstream pipeline halted. Steps 4a, 4b, 4c, and 7b blocked to prevent illegal propagation."}
            </span>
          </div>

          <div>
            <span className="font-bold uppercase tracking-wider text-[8.5px] text-rose-700 block">
              Plan to Fix It:
            </span>
            <ul className="list-disc pl-3 text-[9px] text-slate-700 space-y-0.5">
              {(stage.errorDetails?.planToFix || [
                "Part 1 (Gazette Check): Query gazette registry for closest valid statute authority citation.",
                "Part 2 (Auto-Patch): Normalize and re-encode statutory references using NFKC standard.",
                "Part 3 (Rollback): Use snapshot rollback in Admin Control Plane to restore clean database state."
              ]).map((part, idx) => (
                <li key={idx} className="leading-tight">{part}</li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {/* Meta Row: mode badge, latency, item count */}
      <div
        className="flex items-center gap-2 font-mono text-[9.5px]"
        style={{
          color: isVerified ? "#065F46" : isWarning ? "#92400E" : isError ? "#991B1B" : s.text,
        }}
      >
        <span
          className="rounded px-1.5 py-0.5 font-semibold bg-white/80 border text-[9px]"
          style={{
            borderColor: isVerified ? "#10B981" : `${s.border}66`,
            color: isVerified ? "#065F46" : undefined,
          }}
        >
          {stage.executionMode ?? "sequential"}
        </span>
        {stage.latencyMs !== undefined && (
          <span className={`font-medium ${isVerified ? "text-emerald-700" : "text-slate-500"}`}>
            {stage.latencyMs}ms
          </span>
        )}
        {stage.itemCount !== undefined && stage.itemCount > 0 && (
          <span className={`font-medium ${isVerified ? "text-emerald-700" : "text-slate-500"}`}>
            {stage.itemCount} items
          </span>
        )}
      </div>

      {/* Invisible React Flow connection handles */}
      <Handle type="target" position={Position.Left} className="!opacity-0 !w-2 !h-2" />
      <Handle type="source" position={Position.Right} className="!opacity-0 !w-2 !h-2" />
    </div>
  );
}

const nodeTypes = { stageNode: StageNode };

function layoutStages(stages: PipelineStageNode[]): Map<string, { x: number; y: number }> {
  const g = new dagre.graphlib.Graph();
  g.setGraph({ rankdir: "LR", nodesep: 50, ranksep: 90, marginx: 32, marginy: 32 });
  g.setDefaultEdgeLabel(() => ({}));

  for (const s of stages) {
    const { width, height } = getNodeDimensions(s);
    g.setNode(s.id, { width, height });
  }
  for (const e of PIPELINE_EDGES) {
    if (g.hasNode(e.source) && g.hasNode(e.target)) g.setEdge(e.source, e.target);
  }

  dagre.layout(g);

  const positions = new Map<string, { x: number; y: number }>();
  for (const s of stages) {
    const n = g.node(s.id);
    if (n) {
      const { width, height } = getNodeDimensions(s);
      positions.set(s.id, {
        x: n.x - width / 2,
        y: n.y - height / 2,
      });
    }
  }
  return positions;
}

// Computes topological DAG levels (depth from root)
function computeLevels(stages: PipelineStageNode[]): Map<string, number> {
  const ids = new Set(stages.map((s) => s.id));
  const adj = new Map<string, string[]>();
  const depth = new Map<string, number>();

  for (const s of stages) {
    adj.set(s.id, []);
    depth.set(s.id, 0);
  }
  for (const e of PIPELINE_EDGES) {
    if (ids.has(e.source) && ids.has(e.target)) {
      adj.get(e.source)!.push(e.target);
    }
  }

  const visit = (id: string, stack: Set<string>): number => {
    const cached = depth.get(id) ?? 0;
    if (cached > 0) return cached;
    if (stack.has(id)) return 0;
    stack.add(id);
    let max = 0;
    for (const next of adj.get(id) ?? []) {
      max = Math.max(max, visit(next, stack) + 1);
    }
    stack.delete(id);
    depth.set(id, max);
    return max;
  };

  for (const s of stages) visit(s.id, new Set());
  return depth;
}

const WAVE_INTERVAL_MS = 1400;

export default function PipelineGraph({
  stages = DEFAULT_STAGES,
  onSelectStage,
  onApproveWarning,
  className = "",
}: PipelineGraphProps) {
  const levels = useMemo(() => computeLevels(stages), [stages]);
  const maxLevel = stages.length ? Math.max(...Array.from(levels.values())) : 0;

  const hasError = stages.some((s) => s.status === "error");
  const hasWarning = stages.some((s) => s.status === "warning");

  // Determine maximum active level the flow can reach (halts at failure or warning stage)
  const maxFlowLevel = useMemo(() => {
    if (hasError) {
      const errorStage = stages.find((s) => s.status === "error");
      return errorStage ? (levels.get(errorStage.id) ?? 1) : 1;
    }
    if (hasWarning) {
      const warnStage = stages.find((s) => s.status === "warning");
      return warnStage ? (levels.get(warnStage.id) ?? 2) : 2;
    }
    return maxLevel + 1;
  }, [stages, levels, hasError, hasWarning, maxLevel]);

  // Flow wave: advances along the topological pipeline flow
  const [rawWave, setWave] = useState(0);
  const wave = Math.min(rawWave, maxFlowLevel);

  useEffect(() => {
    const timer = setInterval(() => {
      setWave((w) => (w >= maxFlowLevel ? 0 : w + 1));
    }, WAVE_INTERVAL_MS);
    return () => clearInterval(timer);
  }, [maxFlowLevel]);

  const nodes: Node<StageNodeData>[] = useMemo(() => {
    const positions = layoutStages(stages);
    const selected = stages.find((s) => s.status === "running") || null;

    return stages.map((s) => {
      const level = levels.get(s.id) ?? 0;
      return {
        id: s.id,
        type: "stageNode",
        data: {
          stage: s,
          selected: selected ? s.id === selected.id : false,
          pulsing: wave >= 0 && level === wave,
          visited: wave < 0 || level <= wave,
          onApprove: onApproveWarning,
          isApproving: s.isApproving,
        },
        position: positions.get(s.id) ?? { x: 0, y: 0 },
        selectable: true,
      };
    });
  }, [stages, levels, wave, onApproveWarning]);

  const [flowNodes, setFlowNodes, onNodesChange] = useNodesState<Node<StageNodeData>>(
    [] as Node<StageNodeData>[]
  );

  useEffect(() => {
    setFlowNodes(nodes);
  }, [nodes, setFlowNodes]);

  const edges: Edge[] = useMemo(
    () =>
      PIPELINE_EDGES.filter(
        (e) => stages.some((s) => s.id === e.source) && stages.some((s) => s.id === e.target)
      ).map((e, i) => {
        const sourceStage = stages.find((s) => s.id === e.source);
        const targetStage = stages.find((s) => s.id === e.target);
        const sourceLevel = levels.get(e.source) ?? 0;
        const targetLevel = levels.get(e.target) ?? 0;

        // Is the wave actively traveling along this edge?
        const isWaveActive = wave >= 0 && (sourceLevel === wave || targetLevel === wave);
        const isSourceVerified = sourceStage?.status === "verified";
        const isBothVerified = isSourceVerified && targetStage?.status === "verified";
        const isTargetBlocked =
          targetStage?.status === "idle" &&
          (sourceStage?.status === "error" || sourceStage?.status === "warning");
        const isTargetWarning = targetStage?.status === "warning";
        const isTargetError = targetStage?.status === "error";

        // Animated if wave is active or source is actively verified/running and target is not blocked
        const animated = !isTargetBlocked && (isBothVerified || isWaveActive || isSourceVerified);

        // Edge stroke color & class styling
        let strokeColor = "#94A3B8";
        let edgeClass = "";

        if (isTargetBlocked) {
          strokeColor = "#CBD5E1";
          edgeClass = "pipeline-flow-edge-blocked";
        } else if (isTargetError) {
          strokeColor = "#EF4444";
        } else if (isTargetWarning) {
          strokeColor = "#F59E0B";
          edgeClass = "pipeline-flow-edge-amber";
        } else if (isBothVerified) {
          strokeColor = "#10B981";
          edgeClass = "pipeline-flow-edge-green";
        } else if (isWaveActive) {
          strokeColor = "#3B82F6";
        }

        return {
          id: `e${i}-${e.source}-${e.target}`,
          source: e.source,
          target: e.target,
          type: "smoothstep",
          animated,
          className: edgeClass,
          style: {
            strokeWidth: isBothVerified ? 2.5 : isWaveActive ? 3 : 2,
            stroke: strokeColor,
            filter: isBothVerified
              ? "drop-shadow(0 0 3px rgba(16, 185, 129, 0.45))"
              : isTargetWarning
              ? "drop-shadow(0 0 3px rgba(245, 158, 11, 0.35))"
              : undefined,
            transition: "stroke 350ms ease, stroke-width 300ms ease",
          },
          markerEnd: {
            type: "arrowclosed",
            width: isBothVerified ? 16 : 14,
            height: isBothVerified ? 16 : 14,
            color: strokeColor,
          },
        };
      }),
    [stages, levels, wave]
  );

  return (
    <div
      className={`relative w-full h-[540px] overflow-hidden border border-[#E4E2DC] rounded-xl bg-gradient-to-b from-[#FAF9F6] to-[#F5F3EE] shadow-xs ${className}`}
    >
      <style jsx global>{`
        @keyframes pipelineFlowGreen {
          from {
            stroke-dashoffset: 32;
          }
          to {
            stroke-dashoffset: 0;
          }
        }
        @keyframes pipelineFlowAmber {
          from {
            stroke-dashoffset: 24;
          }
          to {
            stroke-dashoffset: 0;
          }
        }
        .pipeline-flow-edge-green path.react-flow__edge-path {
          stroke-dasharray: 8 5 !important;
          animation: pipelineFlowGreen 0.75s linear infinite !important;
        }
        .pipeline-flow-edge-amber path.react-flow__edge-path {
          stroke-dasharray: 6 4 !important;
          animation: pipelineFlowAmber 1.2s linear infinite !important;
        }
        .pipeline-flow-edge-blocked path.react-flow__edge-path {
          stroke-dasharray: 4 4 !important;
          animation: none !important;
          stroke: #CBD5E1 !important;
        }
      `}</style>

      <ReactFlow
        nodes={flowNodes}
        onNodesChange={onNodesChange}
        edges={edges}
        nodeTypes={nodeTypes}
        onNodeClick={(_, node) => onSelectStage?.(node.id)}
        nodesConnectable={false}
        fitView
        fitViewOptions={{ padding: 0.12 }}
        minZoom={0.25}
        maxZoom={1.5}
      >
        <Background variant={BackgroundVariant.Dots} gap={16} size={1} color="#CBD5E1" />
        <Controls
          showInteractive={false}
          className="!bg-white !border !border-slate-200 !shadow-xs !rounded-lg"
        />
        <MiniMap
          nodeColor={(n) => {
            const st = (n.data as any)?.stage?.status;
            if (st === "verified") return "#10B981";
            if (st === "warning") return "#F59E0B";
            if (st === "error") return "#EF4444";
            if (st === "running") return "#3B82F6";
            return "#94A3B8";
          }}
          className="!bg-white/80 !border !border-slate-200 !rounded-lg"
          zoomable
          pannable
        />
      </ReactFlow>
    </div>
  );
}
