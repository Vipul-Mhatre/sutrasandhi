"use client";

import React, { useState, useEffect, useMemo, useCallback } from "react";
import {
  ReactFlow,
  Controls,
  Background,
  BackgroundVariant,
  MiniMap,
  BaseEdge,
  getBezierPath,
  EdgeLabelRenderer,
  MarkerType,
  useReactFlow,
  ReactFlowProvider,
  type Node,
  type Edge,
  type EdgeProps,
  type NodeMouseHandler,
  type NodeTypes,
  type EdgeTypes,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import dagre from "@dagrejs/dagre";
import {
  GitFork,
  Maximize2,
  Minimize2,
  RotateCcw,
} from "lucide-react";
import { RegulatoryDocNode, RegulatoryDocNodeData } from "./RegulatoryDocNode";

export interface VersionNode {
  id: string;
  label: string;
  subLabel?: string;
  ref: string;
  publishedDate?: string;
  effectiveDate?: string;
  badge: string;
  badgeColor?: "gray" | "blue" | "green" | "purple" | "emerald";
  kind?: string;
  versionLabel?: string;
  parentId?: string;
}

export interface VersionEdge {
  id: string;
  source: string;
  target: string;
  label: string;
}

interface VersionFlowDAGProps {
  nodes: VersionNode[];
  edges: VersionEdge[];
  selectedNodeId: string;
  onSelectNode: (nodeId: string, parentNodeId?: string) => void;
  pillarTitle: string;
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
}

// Same palette as LineageGraph.tsx
const EDGE_STYLES: Record<string, { color: string; dash: string | undefined }> = {
  repeals: { color: "#DC2626", dash: undefined },
  replaces: { color: "#2563EB", dash: undefined },
  amends: { color: "#D97706", dash: "7 4" },
  refers_to: { color: "#64748B", dash: "2 4" },
};

/**
 * Custom Edge with Bezier path and labeled pill matching LineageGraph.tsx
 */
function RelationEdge({
  id,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  data,
  markerEnd,
  selected,
}: EdgeProps<Edge<{ label: string; verified?: boolean; isSelected?: boolean }>>) {
  const label = (data?.label || "amends").toLowerCase();
  const s = EDGE_STYLES[label] ?? EDGE_STYLES.amends;

  const [path, labelX, labelY] = getBezierPath({
    sourceX,
    sourceY,
    targetX,
    targetY,
    sourcePosition,
    targetPosition,
  });

  const isActive = selected || data?.isSelected;

  return (
    <>
      <BaseEdge
        id={id}
        path={path}
        markerEnd={markerEnd}
        interactionWidth={14}
        style={{
          strokeWidth: isActive ? 2.5 : 1.5,
          stroke: isActive ? "#2563EB" : s.color,
          strokeDasharray: s.dash,
          opacity: 1,
        }}
      />
      <EdgeLabelRenderer>
        <div
          className="react-flow__edge-textbg pointer-events-auto absolute cursor-pointer rounded-full border px-2 py-0.5 font-mono text-[9px] font-semibold shadow-2xs transition-transform hover:scale-105"
          style={{
            transform: `translate(-50%, -50%) translate(${labelX}px, ${labelY}px)`,
            backgroundColor: "#FFFFFF",
            borderColor: (isActive ? "#2563EB" : s.color) + "66",
            color: isActive ? "#2563EB" : s.color,
          }}
        >
          {label.replace(/_/g, " ")}
        </div>
      </EdgeLabelRenderer>
    </>
  );
}

const nodeTypes: NodeTypes = {
  regulatoryDocNode: RegulatoryDocNode as any,
};

const edgeTypes: EdgeTypes = {
  relationEdge: RelationEdge as any,
};

const NODE_WIDTH = 224;
const NODE_HEIGHT = 100;

/**
 * Computes Left-to-Right (LR) hierarchical positions using @dagrejs/dagre, identical to LineageGraph.tsx
 */
function getDagreLayout(
  rawNodes: VersionNode[],
  rawEdges: VersionEdge[],
  selectedId: string
): { flowNodes: Node<RegulatoryDocNodeData>[]; flowEdges: Edge[] } {
  if (rawNodes.length === 0) return { flowNodes: [], flowEdges: [] };

  const g = new dagre.graphlib.Graph();
  g.setGraph({
    rankdir: "LR", // Left-to-Right timeline flow, matching LineageGraph.tsx
    nodesep: 45,
    ranksep: 130,
    edgeSep: 40,
    marginx: 24,
    marginy: 24,
    ranker: "network-simplex",
  });
  g.setDefaultEdgeLabel(() => ({ weight: 2 }));

  rawNodes.forEach((node) => {
    g.setNode(node.id, { width: NODE_WIDTH, height: NODE_HEIGHT });
  });

  rawEdges.forEach((edge) => {
    if (g.hasNode(edge.source) && g.hasNode(edge.target)) {
      g.setEdge(edge.source, edge.target);
    }
  });

  dagre.layout(g);

  const flowNodes: Node<RegulatoryDocNodeData>[] = rawNodes.map((node) => {
    const nodeWithPos = g.node(node.id);
    return {
      id: node.id,
      type: "regulatoryDocNode",
      position: {
        x: (nodeWithPos?.x ?? 0) - NODE_WIDTH / 2,
        y: (nodeWithPos?.y ?? 0) - NODE_HEIGHT / 2,
      },
      data: {
        id: node.id,
        label: node.label,
        subLabel: node.subLabel,
        ref: node.ref,
        publishedDate: node.publishedDate,
        effectiveDate: node.effectiveDate,
        badge: node.badge,
        badgeColor: node.badgeColor,
        versionLabel: node.versionLabel,
        isSelected: node.id === selectedId,
      },
      selected: node.id === selectedId,
    };
  });

  const flowEdges: Edge[] = rawEdges.map((edge) => {
    const labelKey = (edge.label || "amends").toLowerCase();
    const styleInfo = EDGE_STYLES[labelKey] ?? EDGE_STYLES.amends;
    const isSelectedEdge = edge.source === selectedId || edge.target === selectedId;

    return {
      id: edge.id || `edge-${edge.source}-${edge.target}`,
      source: edge.source,
      target: edge.target,
      type: "relationEdge",
      data: {
        label: edge.label || "amends",
        isSelected: isSelectedEdge,
      },
      style: {
        stroke: isSelectedEdge ? "#2563EB" : styleInfo.color,
        strokeWidth: isSelectedEdge ? 2 : 1.5,
      },
      markerEnd: {
        type: MarkerType.ArrowClosed,
        color: isSelectedEdge ? "#2563EB" : styleInfo.color,
        width: 14,
        height: 14,
      },
    };
  });

  return { flowNodes, flowEdges };
}

/**
 * Inner Flow Canvas with access to useReactFlow()
 */
function FlowCanvasInner({
  nodes: rawNodes,
  edges: rawEdges,
  selectedNodeId,
  onSelectNode,
  pillarTitle,
  isFullscreen,
  onToggleFullscreen,
}: VersionFlowDAGProps) {
  const { fitView, zoomTo } = useReactFlow();
  const [zoomLevel, setZoomLevel] = useState<number>(100);

  // Compute Dagre LR layout
  const { flowNodes, flowEdges } = useMemo(() => {
    return getDagreLayout(rawNodes, rawEdges, selectedNodeId);
  }, [rawNodes, rawEdges, selectedNodeId]);

  // Recenter when nodes change
  useEffect(() => {
    const timer = setTimeout(() => {
      fitView({ padding: 0.18, duration: 350 });
    }, 50);
    return () => clearTimeout(timer);
  }, [rawNodes, fitView]);

  // Handle Node Click
  const handleNodeClick: NodeMouseHandler = useCallback(
    (_, node) => {
      const incoming = rawEdges.find((e) => e.target === node.id);
      let parentId = incoming?.source;

      if (!parentId) {
        const idx = rawNodes.findIndex((n) => n.id === node.id);
        if (idx > 0) {
          parentId = rawNodes[idx - 1].id;
        } else {
          parentId = rawNodes[0]?.id;
        }
      }

      onSelectNode(node.id, parentId);
    },
    [rawEdges, rawNodes, onSelectNode]
  );

  const handleZoomChange = (val: number) => {
    setZoomLevel(val);
    zoomTo(val / 100, { duration: 250 });
  };

  const handleResetLayout = () => {
    fitView({ padding: 0.18, duration: 400 });
    setZoomLevel(100);
  };

  return (
    <div className="flex flex-col h-full bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
      {/* Card Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200 bg-white shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-7 h-7 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
            <GitFork className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <h3 className="text-xs font-bold text-slate-900 tracking-tight">Regulatory Version Flow</h3>
            <p className="text-[10px] text-slate-500 truncate max-w-[190px]">{pillarTitle}</p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          {/* Zoom Selector */}
          <select
            value={zoomLevel}
            onChange={(e) => handleZoomChange(Number(e.target.value))}
            className="text-[11px] font-medium bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg px-2 py-1 text-slate-700 cursor-pointer focus:outline-hidden"
          >
            <option value={75}>🔍 75%</option>
            <option value={100}>🔍 100%</option>
            <option value={125}>🔍 125%</option>
          </select>

          {/* Fit View / Center Button */}
          <button
            type="button"
            onClick={handleResetLayout}
            title="Fit View & Center Graph"
            className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>

          {/* Fullscreen Toggle */}
          <button
            type="button"
            onClick={onToggleFullscreen}
            title={isFullscreen ? "Exit Fullscreen" : "Fullscreen"}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
          >
            {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {/* React Flow Canvas */}
      <div className="relative flex-1 bg-slate-50/50">
        <ReactFlow
          nodes={flowNodes}
          edges={flowEdges}
          nodeTypes={nodeTypes}
          edgeTypes={edgeTypes}
          onNodeClick={handleNodeClick}
          fitView
          fitViewOptions={{ padding: 0.18 }}
          minZoom={0.3}
          maxZoom={1.8}
          proOptions={{ hideAttribution: true }}
          className="select-none"
        >
          <Background variant={BackgroundVariant.Dots} gap={16} size={1} color="#CBD5E1" />
          <Controls
            className="!bg-white !shadow-sm !border !border-slate-200 !rounded-xl !p-0.5"
            showInteractive={false}
          />
          <MiniMap
            pannable
            zoomable
            position="bottom-right"
            maskColor="rgba(248, 250, 252, 0.75)"
            style={{
              border: "1px solid #E2E8F0",
              borderRadius: 8,
              backgroundColor: "#FFFFFF",
              width: 100,
              height: 65,
            }}
          />
        </ReactFlow>
      </div>
    </div>
  );
}

/**
 * Main VersionFlowDAG Component with SSR Guard & ReactFlowProvider
 */
export function VersionFlowDAG(props: VersionFlowDAGProps) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return (
      <div className="flex flex-col h-full bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs items-center justify-center text-slate-400 gap-2">
        <div className="w-7 h-7 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center animate-pulse">
          <GitFork className="w-4 h-4" />
        </div>
        <span className="text-xs font-mono">Initializing Flow Canvas...</span>
      </div>
    );
  }

  return (
    <ReactFlowProvider>
      <FlowCanvasInner {...props} />
    </ReactFlowProvider>
  );
}
