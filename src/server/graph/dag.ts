import { DirectedGraph } from "graphology";

export interface DagNodeAttributes {
  id: string;
  label?: string;
  versionLabel?: string;
  effectiveDate?: string;
  kind?: string;
  [key: string]: any;
}

export interface DagEdgeAttributes {
  id?: string;
  edgeType?: string; // 'repeals' | 'replaces' | 'amends' | 'derived_from' | 'merged_from'
  verified?: boolean;
  [key: string]: any;
}

export class DirectedAcyclicGraph {
  public graph: DirectedGraph;

  constructor() {
    this.graph = new DirectedGraph();
  }

  addNode(id: string, attributes: DagNodeAttributes = { id }): void {
    if (!this.graph.hasNode(id)) {
      this.graph.addNode(id, attributes);
    } else {
      this.graph.mergeNodeAttributes(id, attributes);
    }
  }

  addEdge(source: string, target: string, attributes: DagEdgeAttributes = {}): void {
    if (!this.graph.hasNode(source)) this.addNode(source);
    if (!this.graph.hasNode(target)) this.addNode(target);

    if (!this.graph.hasEdge(source, target)) {
      this.graph.addEdge(source, target, attributes);
    }
    this.assertAcyclic();
  }

  assertAcyclic(): void {
    if (this.hasCycle()) {
      throw new Error("Cycle detected in graph; DAG must be strictly acyclic.");
    }
  }

  hasCycle(): boolean {
    const visited = new Set<string>();
    const recStack = new Set<string>();

    const dfs = (node: string): boolean => {
      visited.add(node);
      recStack.add(node);

      const neighbors = this.graph.outNeighbors(node);
      for (const neighbor of neighbors) {
        if (!visited.has(neighbor)) {
          if (dfs(neighbor)) return true;
        } else if (recStack.has(neighbor)) {
          return true;
        }
      }

      recStack.delete(node);
      return false;
    };

    for (const node of this.graph.nodes()) {
      if (!visited.has(node)) {
        if (dfs(node)) return true;
      }
    }
    return false;
  }

  /**
   * Returns direct immediate parents of `nodeId`
   */
  directParents(nodeId: string): string[] {
    if (!this.graph.hasNode(nodeId)) return [];
    return this.graph.inNeighbors(nodeId);
  }

  /**
   * Returns all ancestors (nodes that can reach `nodeId`)
   */
  ancestors(nodeId: string): string[] {
    if (!this.graph.hasNode(nodeId)) return [];
    const result = new Set<string>();
    const queue = [...this.graph.inNeighbors(nodeId)];

    while (queue.length > 0) {
      const current = queue.shift()!;
      if (!result.has(current)) {
        result.add(current);
        queue.push(...this.graph.inNeighbors(current));
      }
    }
    return Array.from(result);
  }

  /**
   * Returns all descendants (nodes reachable from `nodeId`)
   */
  descendants(nodeId: string): string[] {
    if (!this.graph.hasNode(nodeId)) return [];
    const result = new Set<string>();
    const queue = [...this.graph.outNeighbors(nodeId)];

    while (queue.length > 0) {
      const current = queue.shift()!;
      if (!result.has(current)) {
        result.add(current);
        queue.push(...this.graph.outNeighbors(current));
      }
    }
    return Array.from(result);
  }

  /**
   * Topological sorting of nodes (Kahn's algorithm)
   */
  topoOrder(): string[] {
    const inDegree: Record<string, number> = {};
    for (const node of this.graph.nodes()) {
      inDegree[node] = this.graph.inDegree(node);
    }

    const queue: string[] = [];
    for (const [node, deg] of Object.entries(inDegree)) {
      if (deg === 0) queue.push(node);
    }

    const order: string[] = [];
    while (queue.length > 0) {
      const u = queue.shift()!;
      order.push(u);

      for (const v of this.graph.outNeighbors(u)) {
        inDegree[v]--;
        if (inDegree[v] === 0) {
          queue.push(v);
        }
      }
    }

    if (order.length !== this.graph.order) {
      throw new Error("Cycle detected during topological sort");
    }

    return order;
  }

  /**
   * All paths between source and target up to max limit
   */
  allPaths(source: string, target: string, limit: number = 20): string[][] {
    const paths: string[][] = [];
    if (!this.graph.hasNode(source) || !this.graph.hasNode(target)) return paths;

    const dfs = (current: string, currentPath: string[]) => {
      if (paths.length >= limit) return;
      if (current === target) {
        paths.push([...currentPath]);
        return;
      }

      for (const neighbor of this.graph.outNeighbors(current)) {
        if (!currentPath.includes(neighbor)) {
          currentPath.push(neighbor);
          dfs(neighbor, currentPath);
          currentPath.pop();
        }
      }
    };

    dfs(source, [source]);
    return paths;
  }

  /**
   * Lowest Common Ancestors of two nodes (e.g. for multi-parent merges)
   */
  lowestCommonAncestors(nodeA: string, nodeB: string): string[] {
    const ancestorsA = new Set([nodeA, ...this.ancestors(nodeA)]);
    const ancestorsB = new Set([nodeB, ...this.ancestors(nodeB)]);

    const common = Array.from(ancestorsA).filter((n) => ancestorsB.has(n));
    if (common.length <= 1) return common;

    // Filter down to nodes with no descendants in common
    return common.filter((c) => {
      const desc = this.descendants(c);
      return !desc.some((d) => common.includes(d));
    });
  }

  /**
   * Direct parent diff pair resolver:
   * When user clicks 'v2', resolves the primary direct parent ('v1') or immediate ancestor.
   * If multi-parent, returns all immediate parents.
   */
  directParentDiffPair(nodeId: string): { child: string; parents: string[]; primaryParent: string | null } {
    if (!this.graph.hasNode(nodeId)) {
      return { child: nodeId, parents: [], primaryParent: null };
    }

    const parents = this.graph.inNeighbors(nodeId);
    return {
      child: nodeId,
      parents,
      primaryParent: parents.length > 0 ? parents[0] : null,
    };
  }
}
