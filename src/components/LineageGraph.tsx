"use client";

import React, { useEffect, useRef } from "react";
import cytoscape, { Core } from "cytoscape";
import dagre from "cytoscape-dagre";

// Module-level singleton guard to prevent cytoscape.use() multiple-registration errors
let isDagreRegistered = false;
if (typeof window !== "undefined" && !isDagreRegistered) {
  try {
    cytoscape.use(dagre);
    isDagreRegistered = true;
  } catch {}
}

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

export default function LineageGraph({
  nodes,
  edges,
  onNodeClick,
  onEdgeClick,
  className = "",
}: LineageGraphProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const cyRef = useRef<Core | null>(null);

  useEffect(() => {
    if (!containerRef.current) return;

    const elements = [
      ...nodes.map((n) => ({
        data: {
          id: n.id,
          label: n.label,
          rbiRef: n.rbiRef || "",
          status: n.status,
          kind: n.kind || "circular",
        },
      })),
      ...edges.map((e) => ({
        data: {
          id: e.id,
          source: e.source,
          target: e.target,
          label: e.label,
          verified: e.verified ?? true,
        },
      })),
    ];

    const cy = cytoscape({
      container: containerRef.current,
      elements,
      boxSelectionEnabled: false,
      autounselectify: false,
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
            "text-max-width": "140px",
            shape: "round-rectangle",
            width: 170,
            height: 60,
            padding: "8px",
            "border-width": 2,
          },
        },
        {
          selector: "node[status = 'in_force']",
          style: {
            "background-color": "#ECFDF5",
            "border-color": "#10B981",
            color: "#065F46",
          },
        },
        {
          selector: "node[status = 'not_yet_effective']",
          style: {
            "background-color": "#EFF6FF",
            "border-color": "#3B82F6",
            color: "#1E40AF",
          },
        },
        {
          selector: "node[status = 'repealed']",
          style: {
            "background-color": "#FEF2F2",
            "border-color": "#EF4444",
            color: "#991B1B",
            opacity: 0.8,
          },
        },
        {
          selector: "node[status = 'replaced']",
          style: {
            "background-color": "#FFFBEB",
            "border-color": "#F59E0B",
            color: "#92400E",
          },
        },
        {
          selector: "edge",
          style: {
            width: 2,
            "target-arrow-shape": "triangle",
            "curve-style": "bezier",
            label: "data(label)",
            "font-family": "JetBrains Mono, monospace",
            "font-size": "9px",
            "font-weight": 600,
            "text-background-opacity": 1,
            "text-background-color": "#FFFFFF",
            "text-background-padding": "2px",
            "text-border-width": 1,
            "text-border-color": "#E4E2DC",
          },
        },
        {
          selector: "edge[label = 'repeals']",
          style: {
            "line-color": "#DC2626",
            "target-arrow-color": "#DC2626",
            "line-style": "solid",
          },
        },
        {
          selector: "edge[label = 'replaces']",
          style: {
            "line-color": "#2563EB",
            "target-arrow-color": "#2563EB",
            "line-style": "solid",
          },
        },
        {
          selector: "edge[label = 'amends']",
          style: {
            "line-color": "#D97706",
            "target-arrow-color": "#D97706",
            "line-style": "dashed",
          },
        },
        {
          selector: "edge[label = 'refers_to']",
          style: {
            "line-color": "#64748B",
            "target-arrow-color": "#64748B",
            "line-style": "dotted",
          },
        },
      ],
      layout: {
        name: "dagre",
        rankDir: "LR", // left to right by timeline
        nodeSep: 60,
        rankSep: 90,
      } as unknown as cytoscape.LayoutOptions,
    });

    cy.on("tap", "node", (evt) => {
      if (onNodeClick) onNodeClick(evt.target.id());
    });

    cy.on("tap", "edge", (evt) => {
      if (onEdgeClick) onEdgeClick(evt.target.id());
    });

    cyRef.current = cy;

    return () => {
      cy.destroy();
    };
  }, [nodes, edges, onNodeClick, onEdgeClick]);

  return (
    <div className={`relative w-full h-[500px] border border-[#E4E2DC] rounded-lg bg-[#FAF9F6] ${className}`}>
      <div ref={containerRef} className="w-full h-full" />
    </div>
  );
}
