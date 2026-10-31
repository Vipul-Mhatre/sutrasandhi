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
  Position,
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
  ArrowRight,
  Layers,
  ZoomIn,
  ZoomOut,
  Expand,
  Shrink,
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
  predecessorNodeId?: string;
  onSelectNode: (nodeId: string, parentNodeId?: string) => void;
  pillarTitle: string;
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
  isExpanded?: boolean;
  isShrunk?: boolean;
  onExpand?: () => void;
  onShrink?: () => void;
  isWideView?: boolean;
  onToggleWideView?: () => void;
}

// Lineage relation palette
const EDGE_STYLES: Record<string, { color: string; dash: string | undefined }> = {
  "repeals & replaces": { color: "#2563EB", dash: undefined },
  repeals: { color: "#DC2626", dash: undefined },
  replaces: { color: "#2563EB", dash: undefined },
  amends: { color: "#D97706", dash: "6 4" },
  refers_to: { color: "#64748B", dash: "3 3" },
};

/**
 * Custom Edge with Bezier path, glowing active state, and label pill
 */
function RelationEdge({
  id,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition = Position.Bottom,
  targetPosition = Position.Top,
  data,
  markerEnd,
  selected,
}: EdgeProps<Edge<{ label: string; isSelected?: boolean; isActivePair?: boolean }>>) {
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

  const isActivePair = data?.isActivePair || selected || data?.isSelected;

  return (
    <>
      <BaseEdge
        id={id}
        path={path}
        markerEnd={markerEnd}
        interactionWidth={20}
        style={{
          strokeWidth: isActivePair ? 3 : 1.75,
          stroke: isActivePair ? "#2563EB" : s.color,
          strokeDasharray: isActivePair ? undefined : s.dash,
          opacity: 1,
        }}
      />
      <EdgeLabelRenderer>
        <div
          className={`react-flow__edge-textbg pointer-events-auto absolute cursor-pointer rounded-full border px-2.5 py-0.5 font-mono text-[9px] font-bold shadow-xs transition-all ${
            isActivePair
              ? "bg-blue-600 text-white border-blue-700 shadow-md scale-105"
              : "bg-white text-slate-700 border-slate-300 hover:scale-105"
          }`}
          style={{
            transform: `translate(-50%, -50%) translate(${labelX}px, ${labelY}px)`,
            borderColor: isActivePair ? "#2563EB" : s.color + "99",
            color: isActivePair ? "#FFFFFF" : s.color,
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

const NODE_WIDTH = 240;
const NODE_HEIGHT = 120;

/**
 * Computes Top-to-Bottom (TB) hierarchical positions using @dagrejs/dagre
 */
function getDagreLayout(
  rawNodes: VersionNode[],
  rawEdges: VersionEdge[],
  selectedId: string,
  predecessorId?: string
): { flowNodes: Node<RegulatoryDocNodeData>[]; flowEdges: Edge[] } {
  if (rawNodes.length === 0) return { flowNodes: [], flowEdges: [] };

  const g = new dagre.graphlib.Graph();
  g.setGraph({
    rankdir: "TB", // Top-to-Bottom timeline flow
    nodesep: 40,
    ranksep: 70,
    edgeSep: 30,
    marginx: 32,
    marginy: 32,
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
    const isSelected = node.id === selectedId;
    const isPredecessor = node.id === predecessorId;

    return {
      id: node.id,
      type: "regulatoryDocNode",
      position: {
        x: (nodeWithPos?.x ?? 0) - NODE_WIDTH / 2,
        y: (nodeWithPos?.y ?? 0) - NODE_HEIGHT / 2,
      },
      sourcePosition: Position.Bottom, // Handles connection from bottom edge
      targetPosition: Position.Top,   // Handles connection into top edge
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
        isSelected,
        isPredecessor,
      },
      selected: isSelected,
    };
  });

  const flowEdges: Edge[] = rawEdges.map((edge) => {
    const labelKey = (edge.label || "amends").toLowerCase();
    const styleInfo = EDGE_STYLES[labelKey] ?? EDGE_STYLES.amends;
    const isActivePair =
      (edge.source === predecessorId && edge.target === selectedId) ||
      (edge.source === selectedId && edge.target === predecessorId);

    return {
      id: edge.id || `edge-${edge.source}-${edge.target}`,
      source: edge.source,
      target: edge.target,
      sourceHandle: "source-bottom",
      targetHandle: "target-top",
      type: "relationEdge",
      animated: isActivePair,
      data: {
        label: edge.label || "amends",
        isSelected: isActivePair,
        isActivePair,
      },
      style: {
        stroke: isActivePair ? "#2563EB" : styleInfo.color,
        strokeWidth: isActivePair ? 3 : 1.75,
      },
      markerEnd: {
        type: MarkerType.ArrowClosed,
        color: isActivePair ? "#2563EB" : styleInfo.color,
        width: 16,
        height: 16,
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
  predecessorNodeId,
  onSelectNode,
  pillarTitle,
  isFullscreen,
  onToggleFullscreen,
  isExpanded,
  isShrunk,
  onExpand,
  onShrink,
  isWideView,
  onToggleWideView,
}: VersionFlowDAGProps) {
  const { fitView, zoomTo, zoomIn, zoomOut } = useReactFlow();
  const [zoomLevel, setZoomLevel] = useState<number>(100);

  const isCurrentlyExpanded = isExpanded ?? isWideView ?? false;
  const isCurrentlyShrunk = isShrunk ?? false;

  // Compute Dagre TB layout
  const { flowNodes, flowEdges } = useMemo(() => {
    return getDagreLayout(rawNodes, rawEdges, selectedNodeId, predecessorNodeId);
  }, [rawNodes, rawEdges, selectedNodeId, predecessorNodeId]);

  // Recenter when nodes change or layout changes
  useEffect(() => {
    const timer = setTimeout(() => {
      fitView({ padding: 0.2, duration: 400 });
    }, 80);
    return () => clearTimeout(timer);
  }, [rawNodes, isCurrentlyExpanded, isCurrentlyShrunk, fitView]);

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
    fitView({ padding: 0.2, duration: 400 });
    setZoomLevel(100);
  };

  return (
    <div className="flex flex-col h-full bg-white rounded-2xl border border-slate-200/90 overflow-hidden shadow-xs">
      {/* Star-of-the-Show Card Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200 bg-gradient-to-r from-slate-50 via-white to-blue-50/20 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-xl bg-blue-600 text-white flex items-center justify-center shadow-xs shrink-0">
            <GitFork className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h3 className="text-xs font-bold text-slate-900 tracking-tight">Regulatory Version Flow</h3>
            </div>
            <p className="text-[10px] text-slate-500 truncate max-w-[240px] font-medium">{pillarTitle}</p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          {/* Zoom Selector */}
          <select
            value={zoomLevel}
            onChange={(e) => handleZoomChange(Number(e.target.value))}
            className="text-[11px] font-semibold bg-white hover:bg-slate-50 border border-slate-200 rounded-lg px-2 py-1 text-slate-700 cursor-pointer focus:outline-hidden shadow-2xs"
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
            className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>

          {/* Shrink View Button */}
          {onShrink && (
            <button
              type="button"
              onClick={onShrink}
              disabled={isCurrentlyShrunk}
              title={
                isCurrentlyExpanded
                  ? "Restore standard size"
                  : isCurrentlyShrunk
                  ? "Already compact"
                  : "Shrink Version Flow (Compact)"
              }
              className={`p-1.5 rounded-lg transition-colors ${
                isCurrentlyShrunk
                  ? "text-slate-300 cursor-not-allowed"
                  : isCurrentlyExpanded
                  ? "bg-slate-100 text-slate-700 hover:bg-slate-200"
                  : "text-slate-500 hover:text-slate-900 hover:bg-slate-100"
              }`}
            >
              <Shrink className="w-3.5 h-3.5" />
            </button>
          )}

          {/* Expand View Button */}
          {onExpand ? (
            <button
              type="button"
              onClick={onExpand}
              disabled={isCurrentlyExpanded}
              title={
                isCurrentlyExpanded
                  ? "Already expanded"
                  : isCurrentlyShrunk
                  ? "Restore standard size"
                  : "Expand Version Flow"
              }
              className={`p-1.5 rounded-lg transition-colors ${
                isCurrentlyExpanded
                  ? "bg-blue-100 text-blue-700 font-bold"
                  : "text-slate-500 hover:text-slate-900 hover:bg-slate-100"
              }`}
            >
              <Expand className="w-3.5 h-3.5" />
            </button>
          ) : onToggleWideView ? (
            <button
              type="button"
              onClick={onToggleWideView}
              title={isCurrentlyExpanded ? "Restore standard 3-column view" : "Expand flow chart (Star of the Show)"}
              className={`p-1.5 rounded-lg transition-colors ${
                isCurrentlyExpanded
                  ? "bg-blue-100 text-blue-700 font-bold"
                  : "text-slate-500 hover:text-slate-900 hover:bg-slate-100"
              }`}
            >
              {isCurrentlyExpanded ? <Shrink className="w-3.5 h-3.5" /> : <Expand className="w-3.5 h-3.5" />}
            </button>
          ) : null}

          {/* Fullscreen Toggle */}
          <button
            type="button"
            onClick={onToggleFullscreen}
            title={isFullscreen ? "Exit Fullscreen" : "Fullscreen"}
            className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors"
          >
            {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {/* Interactive Breadcrumb Ribbon: Star-of-the-Show Multi-Hop Chain */}
      <div className="px-4 py-1.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between text-[10px] shrink-0 overflow-x-auto no-scrollbar">
        <div className="flex items-center gap-1.5 text-slate-600 font-mono">
          <span className="font-semibold text-slate-400 uppercase tracking-wider text-[9px]">Active Chain:</span>
          {rawNodes.map((node, i) => {
            const isTarget = node.id === selectedNodeId;
            const isParent = node.id === predecessorNodeId;
            return (
              <React.Fragment key={node.id}>
                {i > 0 && (
                  <span className="text-slate-400 font-bold flex items-center">
                    <ArrowRight className="w-3 h-3 text-blue-500" />
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => onSelectNode(node.id, i > 0 ? rawNodes[i - 1].id : undefined)}
                  className={`px-2 py-0.5 rounded font-semibold transition-all ${
                    isTarget
                      ? "bg-blue-600 text-white shadow-2xs"
                      : isParent
                      ? "bg-amber-100 text-amber-800 border border-amber-300"
                      : "bg-white text-slate-600 border border-slate-200 hover:border-slate-300"
                  }`}
                >
                  {node.versionLabel || `v${i + 1}`} ({node.badge})
                </button>
              </React.Fragment>
            );
          })}
        </div>

        <div className="text-[10px] font-mono text-slate-400 shrink-0 ml-2">
          {rawNodes.length} Circulars Connected
        </div>
      </div>

      {/* React Flow Canvas */}
      <div className="relative flex-1 bg-gradient-to-b from-slate-50/70 to-slate-100/40">
        <ReactFlow
          nodes={flowNodes}
          edges={flowEdges}
          nodeTypes={nodeTypes}
          edgeTypes={edgeTypes}
          onNodeClick={handleNodeClick}
          fitView
          fitViewOptions={{ padding: 0.2 }}
          minZoom={0.25}
          maxZoom={2}
          proOptions={{ hideAttribution: true }}
          className="select-none"
        >
          <Background variant={BackgroundVariant.Dots} gap={20} size={1.2} color="#CBD5E1" />
          <Controls
            className="!bg-white !shadow-sm !border !border-slate-200 !rounded-xl !p-0.5 !left-4 !top-4"
            showInteractive={false}
          />
          <MiniMap
            pannable
            zoomable
            position="bottom-right"
            maskColor="rgba(248, 250, 252, 0.75)"
            style={{
              border: "1px solid #CBD5E1",
              borderRadius: 8,
              backgroundColor: "#FFFFFF",
              width: 110,
              height: 70,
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
        <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center animate-pulse">
          <GitFork className="w-4 h-4" />
        </div>
        <span className="text-xs font-mono font-medium">Initializing Regulatory Flow Canvas...</span>
      </div>
    );
  }

  return (
    <ReactFlowProvider>
      <FlowCanvasInner {...props} />
    </ReactFlowProvider>
  );
}
