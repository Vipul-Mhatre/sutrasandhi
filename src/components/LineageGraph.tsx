"use client";

import React, { useMemo } from "react";
import {
  BaseEdge,
  Background,
  BackgroundVariant,
  Controls,
  EdgeLabelRenderer,
  Handle,
  MiniMap,
  Position,
  ReactFlow,
  useNodesState,
  getBezierPath,
  ReactFlowProvider,
  type Edge,
  type EdgeProps,
  type Node,
  type NodeProps,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import dagre from "@dagrejs/dagre";

export interface GraphNode {
  id: string;
  label: string;
  rbiRef?: string;
  effectiveDate?: string;
  status: "in_force" | "not_yet_effective" | "repealed" | "replaced";
  kind?: string;
}

export interface GraphEdge {
  id: string;
  source: string;
  target: string;
  label: "repeals" | "replaces" | "amends" | "refers_to";
  verified?: boolean;
}

interface LineageGraphProps {
  nodes: GraphNode[];
  edges: GraphEdge[];
  onNodeClick?: (nodeId: string) => void;
  onEdgeClick?: (edgeId: string) => void;
  className?: string;
}

// Same palette as the previous Cytoscape theme
const STATUS_STYLES: Record<
  GraphNode["status"],
  { bg: string; border: string; text: string; badge: string }
> = {
  in_force: { bg: "#ECFDF5", border: "#10B981", text: "#065F46", badge: "#D1FAE5" },
  not_yet_effective: { bg: "#EFF6FF", border: "#3B82F6", text: "#1E40AF", badge: "#DBEAFE" },
  repealed: { bg: "#FEF2F2", border: "#EF4444", text: "#991B1B", badge: "#FEE2E2" },
  replaced: { bg: "#FFFBEB", border: "#F59E0B", text: "#92400E", badge: "#FEF3C7" },
};

const EDGE_STYLES: Record<
  GraphEdge["label"],
  { color: string; dash: string | undefined }
> = {
  repeals: { color: "#DC2626", dash: undefined },
  replaces: { color: "#2563EB", dash: undefined },
  amends: { color: "#D97706", dash: "7 4" },
  refers_to: { color: "#64748B", dash: "2 4" },
};

const NODE_WIDTH = 188;
const NODE_HEIGHT = 72;

type LineageNodeData = { item: GraphNode; dimmed?: boolean };

function RegulationNode({ data }: NodeProps<Node<LineageNodeData>>) {
  const { item, dimmed } = data;
  const s = STATUS_STYLES[item.status] ?? STATUS_STYLES.in_force;

  return (
    <div
      className="relative flex h-full w-full cursor-pointer flex-col justify-center gap-1 rounded-lg px-3 py-2 transition-shadow"
      style={{
        background: `linear-gradient(180deg, #FFFFFF 0%, ${s?.bg ?? "#F8FAFC"} 100%)`,
        border: `2px solid ${s.border}`,
        opacity: dimmed ? 0.55 : 1,
        boxShadow: "0 1px 3px rgba(30, 41, 59, 0.08)",
      }}
    >
      <div className="flex items-center justify-between gap-2 min-w-0">
        <span
          className="truncate text-[11.5px] font-semibold leading-tight text-[#1F2937]"
          style={{ display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden" }}
        >
          {item.label}
        </span>
      </div>

      <div className="flex items-center justify-between gap-2">
        {item.rbiRef ? (
          <span
            className="truncate font-mono text-[9px] font-semibold"
            style={{ color: s.text }}
          >
            {item.rbiRef}
          </span>
        ) : (
          <span />
        )}
        <span
          className="shrink-0 rounded px-1 py-0.5 font-mono text-[8.5px] font-semibold tracking-wide uppercase"
          style={{ backgroundColor: s.badge, color: s.text }}
        >
          {item.status.replace(/_/g, " ")}
        </span>
      </div>

      {item.effectiveDate && (
        <span className="font-mono text-[9px]" style={{ color: s.text }}>
          eff. {item.effectiveDate}
        </span>
      )}

      <Handle type="target" position={Position.Left} className="!opacity-0 !w-2 !h-2" />
      <Handle type="source" position={Position.Right} className="!opacity-0 !w-2 !h-2" />
    </div>
  );
}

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
}: EdgeProps<Edge<{ label: GraphEdge["label"]; verified: boolean; onEdgeClick?: (edgeId: string) => void }>>) {
  const { label, verified, onEdgeClick } = data ?? { label: "refers_to", verified: true };

  const [path, labelX, labelY] = getBezierPath({
    sourceX,
    sourceY,
    targetX,
    targetY,
    sourcePosition,
    targetPosition,
  });

  const s = EDGE_STYLES[label] ?? EDGE_STYLES.refers_to;

  return (
    <>
      <BaseEdge
        id={id}
        path={path}
        markerEnd={markerEnd}
        interactionWidth={14}
        onClick={() => onEdgeClick?.(id)}
        style={{
          strokeWidth: 2,
          stroke: s.color,
          strokeDasharray: s.dash,
          opacity: verified === false ? 0.5 : 1,
          cursor: "pointer",
        }}
      />
      <EdgeLabelRenderer>
        <button
          type="button"
          onClick={() => onEdgeClick?.(id)}
          className="react-flow__edge-textbg pointer-events-auto absolute cursor-pointer rounded border px-1 py-0.5 font-mono text-[9px] font-semibold"
          style={{
            transform: `translate(-50%, -50%) translate(${labelX}px, ${labelY}px)`,
            backgroundColor: "#FFFFFF",
            borderColor: s.color + "66",
            color: s.color,
          }}
        >
          {label.replace(/_/g, " ")}
          {verified === false && " (unverified)"}
        </button>
      </EdgeLabelRenderer>
    </>
  );
}

const nodeTypes = { regulationNode: RegulationNode };
const edgeTypes = { relationEdge: RelationEdge };

function layoutTimeline(nodes: GraphNode[], edges: GraphEdge[]): Map<string, { x: number; y: number }> {
  const g = new dagre.graphlib.Graph();
  g.setGraph({
    rankdir: "LR",
    // Generous spacing so cards never touch: vertical gap within a rank and
    // horizontal gap between ranks, sized relative to the node footprint.
    nodesep: 150,
    ranksep: 240,
    edgeSep: 60,
    marginx: 32,
    marginy: 32,
    ranker: "network-simplex",
  });
  g.setDefaultEdgeLabel(() => ({ weight: 2 }));

  for (const n of nodes) {
    g.setNode(n.id, { width: NODE_WIDTH, height: NODE_HEIGHT });
  }
  for (const e of edges) {
    if (g.hasNode(e.source) && g.hasNode(e.target)) g.setEdge(e.source, e.target);
  }

  dagre.layout(g);

  const positions = new Map<string, { x: number; y: number }>();
  let fallbackRow = 0;
  for (const n of nodes) {
    const gn = g.node(n.id);
    if (gn) {
      positions.set(n.id, {
        x: gn.x - NODE_WIDTH / 2,
        y: gn.y - NODE_HEIGHT / 2,
      });
    } else {
      // Dagre couldn't place this node (e.g. isolated from all edges);
      // stack it down the side instead of piling everything at (0, 0).
      positions.set(n.id, {
        x: 0,
        y: fallbackRow++ * (NODE_HEIGHT + 60),
      });
    }
  }
  return positions;
}

function LineageGraphInner({
  nodes,
  edges,
  onNodeClick,
  onEdgeClick,
  className = "",
}: LineageGraphProps) {
  const rfNodes: Node<LineageNodeData>[] = useMemo(() => {
    const positions = layoutTimeline(nodes, edges);
    return nodes.map((n) => ({
      id: n.id,
      type: "regulationNode",
      data: {
        item: n,
        dimmed: n.status === "repealed" || n.status === "replaced",
      },
      position: positions.get(n.id) ?? { x: 0, y: 0 },
      selectable: true,
    }));
  }, [nodes, edges]);

  const [flowNodes, setFlowNodes, onNodesChange] = useNodesState<Node<LineageNodeData>>(
    [] as Node<LineageNodeData>[]
  );

  React.useEffect(() => {
    setFlowNodes(rfNodes);
  }, [rfNodes, setFlowNodes]);

  const rfEdges: Edge[] = useMemo(
    () =>
      edges.map((e) => ({
        id: e.id,
        source: e.source,
        target: e.target,
        type: "relationEdge",
        data: { label: e.label, verified: e.verified ?? true, onEdgeClick },
      })),
    [edges, onEdgeClick]
  );

  return (
    <div
      className={`relative w-full h-[500px] overflow-hidden border border-[#E4E2DC] rounded-lg bg-[#FAF9F6] ${className}`}
    >
      <ReactFlow
        nodes={flowNodes}
        onNodesChange={onNodesChange}
        edges={rfEdges}
        nodeTypes={nodeTypes}
        edgeTypes={edgeTypes}
        onNodeClick={(_, node) => onNodeClick?.(node.id)}
        nodesConnectable={false}
        fitView
        fitViewOptions={{ padding: 0.15 }}
        minZoom={0.2}
        maxZoom={2}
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
            (STATUS_STYLES[(n.data as LineageNodeData)?.item?.status ?? "in_force"] ??
              STATUS_STYLES.in_force).border
          }
        />
      </ReactFlow>
    </div>
  );
}

export default function LineageGraph(props: LineageGraphProps) {
  // useReactFlow (used by BaseEdge/label rendering internals) requires a provider context
  return (
    <ReactFlowProvider>
      <LineageGraphInner {...props} />
    </ReactFlowProvider>
  );
}
