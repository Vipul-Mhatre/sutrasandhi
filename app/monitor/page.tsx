"use client";

import React, { useState, useEffect, useRef, useMemo } from "react";
import Link from "next/link";
import {
  Shield,
  BookOpen,
  Share2,
  Settings,
  RotateCw,
  Plus,
  Bell,
  ChevronLeft,
  ChevronRight,
  Code2,
  Sparkles,
  ArrowRight,
  Send,
  Loader2,
  FileText,
  ExternalLink,
  SlidersHorizontal,
  Lightbulb,
  Expand,
  Shrink,
  Minimize2,
  Maximize2,
  PanelRightClose,
  AlertTriangle,
  CheckCircle2,
  Ticket,
  FolderKanban,
  FileSpreadsheet,
} from "lucide-react";
import * as Diff from "diff";
import { AddSourceModal } from "./AddSourceModal";
import { VersionFlowDAG, VersionNode, VersionEdge } from "./VersionFlowDAG";

interface RegionCard {
  id: string;
  name: string;
  country: string;
  badge: string;
  docCount: number;
  activePillar: string;
}

interface AlignedDiffItem {
  id: string;
  sectionRef: string;
  oldPara: string;
  newPara: string;
  diffSummary?: string;
  wordDiff?: Array<{ value: string; added?: boolean; removed?: boolean }>;
}

export default function MonitorCommandCenterPage() {
  // Navigation & Region State - Include Demo Regulatory Authority (DRA)
  const [activeRegion, setActiveRegion] = useState<string>("DRA");
  const [regionsList, setRegionsList] = useState<RegionCard[]>([
    { id: "DRA", name: "DRA (Demo Authority)", country: "Demo Regulatory Authority", badge: "⚖️", docCount: 2, activePillar: "Digital Lending & Consumer Protection Directives" },
    { id: "SAMA", name: "SAMA", country: "Saudi Arabia", badge: "🇸🇦", docCount: 10, activePillar: "Responsible Finance & AI Governance Framework" },
    { id: "CBUAE", name: "CBUAE", country: "UAE", badge: "🇦🇪", docCount: 10, activePillar: "Capital Adequacy & Corporate Governance Standards" },
    { id: "RBI", name: "RBI", country: "India", badge: "🇮🇳", docCount: 10, activePillar: "Commercial Bank Asset Classification & ECL Framework" },
    { id: "Bank of Ghana", name: "Bank of Ghana", country: "Ghana", badge: "🇬🇭", docCount: 10, activePillar: "Digital Financial Services & Cyber Risk Norms" },
  ]);

  // Version Flow Graph State
  const [nodes, setNodes] = useState<VersionNode[]>([]);
  const [edges, setEdges] = useState<VersionEdge[]>([]);
  const [selectedNodeId, setSelectedNodeId] = useState<string>("");
  const [activePillarTitle, setActivePillarTitle] = useState<string>("");
  const [keyChangeText, setKeyChangeText] = useState<string>("");

  // Workspace Layout & Panel Sizing State (Expand / Shrink / Fullscreen / Hide Assistant)
  const [layoutMode, setLayoutMode] = useState<"default" | "flow-expanded" | "diff-expanded">("default");
  const [isAssistantOpen, setIsAssistantOpen] = useState<boolean>(true);
  const [isGraphFullscreen, setIsGraphFullscreen] = useState<boolean>(false);
  const [isDiffFullscreen, setIsDiffFullscreen] = useState<boolean>(false);

  const isFlowExpanded = layoutMode === "flow-expanded";
  const isFlowShrunk = layoutMode === "diff-expanded";
  const isDiffExpanded = layoutMode === "diff-expanded";
  const isDiffShrunk = layoutMode === "flow-expanded";

  const handleExpandFlow = () => {
    if (layoutMode === "flow-expanded") return;
    if (layoutMode === "diff-expanded") {
      setLayoutMode("default");
    } else {
      setLayoutMode("flow-expanded");
    }
  };

  const handleShrinkFlow = () => {
    if (layoutMode === "diff-expanded") return;
    if (layoutMode === "flow-expanded") {
      setLayoutMode("default");
    } else {
      setLayoutMode("diff-expanded");
    }
  };

  const handleExpandDiff = () => {
    if (layoutMode === "diff-expanded") return;
    if (layoutMode === "flow-expanded") {
      setLayoutMode("default");
    } else {
      setLayoutMode("diff-expanded");
    }
  };

  const handleShrinkDiff = () => {
    if (layoutMode === "flow-expanded") return;
    if (layoutMode === "diff-expanded") {
      setLayoutMode("default");
    } else {
      setLayoutMode("flow-expanded");
    }
  };

  // Backwards compatibility alias
  const isWideView = isFlowExpanded;

  // Comparison State
  const [compareMode, setCompareMode] = useState<"sideBySide" | "inline">("sideBySide");
  const [docAId, setDocAId] = useState<string>("");
  const [docBId, setDocBId] = useState<string>("");
  const [diffItems, setDiffItems] = useState<AlignedDiffItem[]>([]);
  const [loadingDiff, setLoadingDiff] = useState<boolean>(false);

  // AI Assistant & JIRA Integration State
  const [selectedProductDocId, setSelectedProductDocId] = useState<string>("doc-prod-creditpro-24");
  const [createdTickets, setCreatedTickets] = useState<Record<string, { key: string; url: string }>>({});
  const [creatingTicketId, setCreatingTicketId] = useState<string | null>(null);
  const [chatMessages, setChatMessages] = useState<
    Array<{
      sender: "user" | "assistant";
      text?: string;
      intro?: string;
      bullets?: string[];
      effectiveDate?: string;
      sources?: Array<{ id: string; ref: string; title: string; docId: string; paraId?: string }>;
      modelUsed?: string;
      hasConflict?: boolean;
      errorSummary?: string;
      conflicts?: Array<{
        id: string;
        title: string;
        clauseRef: string;
        productViolation: string;
        severity: "Critical" | "High" | "Medium";
        acceptanceCriteria: string[];
        suggestedJiraSummary?: string;
        suggestedJiraDescription?: string;
      }>;
      productDocTitle?: string;
      regPolicyTitle?: string;
    }>
  >([]);
  const [chatInput, setChatInput] = useState<string>("");
  const [aiLoading, setAiLoading] = useState<boolean>(false);
  const [activeCitationHighlight, setActiveCitationHighlight] = useState<string | null>(null);

  // Modal & Sync Status
  const [isAddModalOpen, setIsAddModalOpen] = useState<boolean>(false);
  const [lastSyncTime, setLastSyncTime] = useState<string>("Oct 31, 2026 - 14:32 IST");
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);

  const regionScrollContainerRef = useRef<HTMLDivElement>(null);
  const diffScrollContainerRef = useRef<HTMLDivElement>(null);

  // Format current live IST time
  const getFormattedTime = () => {
    const now = new Date();
    return now.toLocaleString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    }) + " IST";
  };

  // Fetch sources for region from backend
  const fetchRegionSources = async (region: string, forceTargetDocId?: string, forceParentDocId?: string) => {
    setIsRefreshing(true);
    try {
      const res = await fetch(`/api/sources?region=${encodeURIComponent(region)}`);
      const data = await res.json();

      if (data.summaries) {
        setRegionsList(data.summaries);
      }

      const fetchedNodes: VersionNode[] = data.nodes || [];
      const fetchedEdges: VersionEdge[] = data.edges || [];
      setNodes(fetchedNodes);
      setEdges(fetchedEdges);
      setActivePillarTitle(data.activePillar || "Regulatory Governance Framework");
      setKeyChangeText(data.keyChange || "");

      // Select default node pair
      if (fetchedNodes.length > 0) {
        const targetId = forceTargetDocId || (fetchedNodes.length > 1 ? fetchedNodes[1].id : fetchedNodes[0].id);
        const parentId = forceParentDocId || (targetId !== fetchedNodes[0].id ? fetchedNodes[0].id : (fetchedNodes[1]?.id || fetchedNodes[0].id));

        setSelectedNodeId(targetId);
        setDocBId(targetId);
        setDocAId(parentId);
      }

      setLastSyncTime(getFormattedTime());
    } catch (err) {
      console.error("Failed to load region sources:", err);
    } finally {
      setIsRefreshing(false);
    }
  };

  // Initial load and region switch
  useEffect(() => {
    fetchRegionSources(activeRegion);
  }, [activeRegion]);

  // Load Diff data when docAId or docBId changes
  useEffect(() => {
    if (!docAId || !docBId) return;

    let ignore = false;
    setLoadingDiff(true);

    const loadDiff = async () => {
      try {
        const compRes = await fetch(
          `/api/compare?baseDoc=${encodeURIComponent(docAId)}&targetDoc=${encodeURIComponent(docBId)}&mode=replacement`
        );
        const compData = await compRes.json();

        if (!ignore && compData.alignments && compData.alignments.length > 0) {
          const items: AlignedDiffItem[] = compData.alignments.map((a: any) => ({
            id: a.targetParaId || a.id,
            sectionRef: a.targetRef ? `${a.targetRef}` : "Regulatory Clause",
            oldPara: a.beforeSpan,
            newPara: a.afterSpan,
            diffSummary: a.diffSummary,
            wordDiff: a.wordDiff || Diff.diffWordsWithSpace(a.beforeSpan || "", a.afterSpan || ""),
          }));
          setDiffItems(items);
          setLoadingDiff(false);
          return;
        }

        if (!ignore) {
          setDiffItems([]);
          setLoadingDiff(false);
        }
      } catch (err) {
        console.error("Diff load error:", err);
        if (!ignore) {
          setDiffItems([]);
          setLoadingDiff(false);
        }
      }
    };

    loadDiff();

    return () => {
      ignore = true;
    };
  }, [docAId, docBId]);

  // Scroll to bottom of chat on new messages or loading updates
  const chatBottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    chatBottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chatMessages, aiLoading]);

  // Trigger reactive AI conversation query when document pair or region changes
  useEffect(() => {
    if (!docAId || !docBId) return;

    let ignore = false;
    const loadAiAssistantInitial = async () => {
      setAiLoading(true);
      try {
        const docANode = nodes.find((n) => n.id === docAId);
        const docBNode = nodes.find((n) => n.id === docBId);
        const docBLabel = docBNode?.ref || docBNode?.label || docBId;
        const docALabel = docANode?.ref || docANode?.label || docAId;

        const isDRA = activeRegion === "DRA" || docBId.includes("dra");
        const query = isDRA
          ? `Audit product document Digital Credit Pro v2.4 against ${docBLabel}: summarise regulatory policy conflicts and required acceptance criteria`
          : docAId === docBId
          ? `What are the core obligations and supervisory requirements in ${docBLabel}?`
          : `What are the key obligations and differences between ${docALabel} and ${docBLabel}?`;

        const res = await fetch("/api/assistant/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            prompt: query,
            docAId,
            docBId,
            region: activeRegion,
            productDocId: selectedProductDocId,
            auditMode: isDRA,
          }),
        });
        const data = await res.json();
        if (!ignore) {
          setChatMessages([
            {
              sender: "user",
              text: query,
            },
            {
              sender: "assistant",
              intro: data.intro,
              bullets: data.bullets,
              effectiveDate: data.effectiveDate,
              sources: data.sources,
              modelUsed: data.modelUsed,
              hasConflict: data.hasConflict,
              errorSummary: data.errorSummary,
              conflicts: data.conflicts,
              productDocTitle: data.productDocTitle,
              regPolicyTitle: data.regPolicyTitle,
            },
          ]);
        }
      } catch (err) {
        console.error("AI initial query failed:", err);
      } finally {
        if (!ignore) setAiLoading(false);
      }
    };

    loadAiAssistantInitial();

    return () => {
      ignore = true;
    };
  }, [docAId, docBId, activeRegion, nodes, selectedProductDocId]);

  // Handle DAG Node Selection: Automatically select node as docB and direct parent as docA
  const handleSelectDAGNode = (nodeId: string, parentNodeId?: string) => {
    setSelectedNodeId(nodeId);
    setDocBId(nodeId);
    if (parentNodeId && parentNodeId !== nodeId) {
      setDocAId(parentNodeId);
    } else {
      const incomingEdge = edges.find((e) => e.target === nodeId);
      if (incomingEdge && incomingEdge.source !== nodeId) {
        setDocAId(incomingEdge.source);
      } else {
        // Root node: baseline mode
        setDocAId(nodeId);
      }
    }
  };

  // Send Custom Query to AI Assistant
  const handleSendChat = async (promptText: string, productDocOverride?: string, auditOverride?: boolean) => {
    const query = promptText.trim();
    if (!query || aiLoading) return;

    setChatMessages((prev) => [...prev, { sender: "user", text: query }]);
    setChatInput("");
    setAiLoading(true);

    try {
      const prodDocToUse = productDocOverride || selectedProductDocId;
      const res = await fetch("/api/assistant/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt: query,
          docAId,
          docBId,
          region: activeRegion,
          productDocId: prodDocToUse,
          auditMode: auditOverride !== undefined ? auditOverride : Boolean(prodDocToUse),
        }),
      });
      const data = await res.json();

      setChatMessages((prev) => [
        ...prev,
        {
          sender: "assistant",
          intro: data.intro,
          bullets: data.bullets,
          effectiveDate: data.effectiveDate,
          sources: data.sources,
          modelUsed: data.modelUsed,
          hasConflict: data.hasConflict,
          errorSummary: data.errorSummary,
          conflicts: data.conflicts,
          productDocTitle: data.productDocTitle,
          regPolicyTitle: data.regPolicyTitle,
        },
      ]);
    } catch (err) {
      setChatMessages((prev) => [
        ...prev,
        {
          sender: "assistant",
          intro: "Unable to complete request. Please verify network or model configuration.",
          bullets: [],
        },
      ]);
    } finally {
      setAiLoading(false);
    }
  };

  // Trigger audit for selected Product Document
  const handleAuditProductDoc = (prodDocId?: string) => {
    const docIdToUse = prodDocId || selectedProductDocId;
    const targetDocNode = nodes.find((n) => n.id === docBId);
    const targetLabel = targetDocNode?.ref || targetDocNode?.label || docBId;
    const prodDocName =
      docIdToUse === "doc-prod-compliant-30"
        ? "Sovereign Retail Loan Spec (v3.0 - Compliant)"
        : "Digital Credit Pro Specification (v2.4 - Non-Compliant)";

    const promptText = `Audit product document "${prodDocName}" against regulatory policy ${targetLabel}: summarise regulatory conflicts and required acceptance criteria`;
    handleSendChat(promptText, docIdToUse, true);
  };

  // Create Individual JIRA Ticket
  const handleCreateJiraTicket = async (
    conflict: {
      id: string;
      title: string;
      clauseRef: string;
      productViolation: string;
      severity: string;
      acceptanceCriteria: string[];
      suggestedJiraSummary?: string;
      suggestedJiraDescription?: string;
    },
    errorSummary?: string,
    regTitle?: string,
    prodTitle?: string
  ) => {
    setCreatingTicketId(conflict.id);
    try {
      const summary = conflict.suggestedJiraSummary || `[Compliance Defect] ${conflict.title}`;
      const description = `### Regulatory Compliance Conflict
**Regulatory Authority:** Demo Regulatory Authority (DRA)
**Regulatory Directive:** ${regTitle || "DRA Directive 2026-01"}
**Violated Clause:** ${conflict.clauseRef}
**Impacted Product Document:** ${prodTitle || "Digital Credit Pro Specification v2.4"}
**Product Violation:** ${conflict.productViolation}

### Error Summary:
${errorSummary || "Product document conflicts with statutory regulatory directives."}

### Required Acceptance Criteria:
${conflict.acceptanceCriteria.map((c, i) => `${i + 1}. ${c}`).join("\n")}

### Generated By:
SutraSandhi AI Compliance Assistant (Direct JIRA Cloud Sync)`;

      const res = await fetch("/api/jira/create-ticket", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          summary,
          description,
          acceptanceCriteria: conflict.acceptanceCriteria,
          priority: conflict.severity === "Critical" ? "Highest" : conflict.severity === "High" ? "High" : "Medium",
          issueType: "Task",
          labels: ["regulatory-conflict", "dra-compliance", "ai-assistant"],
          metadata: {
            regClause: conflict.clauseRef,
            productDoc: prodTitle,
          },
        }),
      });

      const data = await res.json();
      if (data.key && data.url) {
        setCreatedTickets((prev) => ({
          ...prev,
          [conflict.id]: { key: data.key, url: data.url },
        }));
      }
    } catch (err) {
      console.error("Failed to create Jira ticket:", err);
    } finally {
      setCreatingTicketId(null);
    }
  };

  // Create Consolidated Master JIRA Ticket for all detected conflicts
  const handleCreateMasterJiraTicket = async (
    conflicts: any[],
    errorSummary: string,
    regTitle?: string,
    prodTitle?: string
  ) => {
    setCreatingTicketId("master");
    try {
      const allAcceptanceCriteria: string[] = [];
      conflicts.forEach((c) => {
        if (Array.isArray(c.acceptanceCriteria)) {
          allAcceptanceCriteria.push(...c.acceptanceCriteria);
        }
      });

      const summary = `[Regulatory Compliance Master] Remediate Product Conflicts with ${regTitle || "DRA Directive 2026-01"}`;
      const description = `### Regulatory Compliance Audit Error Summary
${errorSummary}

### Impacted Product:
${prodTitle || "Digital Credit Pro Specification v2.4"}

### Regulatory Breaches Identified:
${conflicts.map((c, idx) => `${idx + 1}. **${c.clauseRef}**: ${c.productViolation}`).join("\n")}

### Consolidated Acceptance Criteria:
${allAcceptanceCriteria.map((c, i) => `${i + 1}. ${c}`).join("\n")}

### Generated By:
SutraSandhi AI Compliance Assistant (Direct JIRA Cloud Sync)`;

      const res = await fetch("/api/jira/create-ticket", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          summary,
          description,
          acceptanceCriteria: allAcceptanceCriteria,
          priority: "Highest",
          issueType: "Task",
          labels: ["regulatory-master-action", "ai-audit", "compliance-defect"],
        }),
      });

      const data = await res.json();
      if (data.key && data.url) {
        setCreatedTickets((prev) => ({
          ...prev,
          master: { key: data.key, url: data.url },
        }));
      }
    } catch (err) {
      console.error("Failed to create master Jira ticket:", err);
    } finally {
      setCreatingTicketId(null);
    }
  };

  // Scroll Column 2 to cited paragraph when clicking citation chip
  const handleScrollToCitation = (paraId?: string, ref?: string) => {
    if (!paraId && !ref) return;
    const targetElement =
      (paraId && document.getElementById(`diff-item-${paraId}`)) ||
      document.querySelector(`[data-ref="${ref}"]`) ||
      diffScrollContainerRef.current?.firstElementChild;

    if (targetElement) {
      targetElement.scrollIntoView({ behavior: "smooth", block: "center" });
      setActiveCitationHighlight(paraId || ref || null);
      setTimeout(() => setActiveCitationHighlight(null), 3000);
    }
  };

  // Carousel scroll handlers
  const scrollRegionCarousel = (direction: "left" | "right") => {
    if (regionScrollContainerRef.current) {
      const scrollAmount = 260;
      regionScrollContainerRef.current.scrollBy({
        left: direction === "left" ? -scrollAmount : scrollAmount,
        behavior: "smooth",
      });
    }
  };

  return (
    <div className="space-y-3">
      {/* Title & Controls Header */}
      <div className="flex items-start justify-between">
        <div>
          <div className="flex items-center gap-2 mb-0.5">
            <span className="text-xs font-mono text-[#5C5C66]">Multi-Region Version Evolution Engine</span>
          </div>
          <h1 className="text-2xl font-bold text-[#1B1B1F]">Regulatory Version Flow & Monitor</h1>
          <p className="text-xs text-[#5C5C66] mt-0.5 font-serif">
            Trace regulatory version evolution, compare clause-by-clause amendments, and query grounded AI obligations.
          </p>
        </div>

        {/* Right Controls */}
        <div className="flex items-center gap-2">
          {/* Assess Organisational Impact CTA Button */}
          <Link
            href="/impact"
            className="bg-emerald-700 hover:bg-emerald-800 text-white font-semibold px-3 py-1.5 rounded-lg text-xs shadow-xs flex items-center gap-1.5 transition-all"
          >
            <span>Assess Organisational Impact</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>

          {/* + Add Source Document Button */}
          <button
            type="button"
            onClick={() => setIsAddModalOpen(true)}
            className="bg-[#2B3A8C] hover:bg-[#1E295F] text-white font-semibold px-3 py-1.5 rounded-lg text-xs shadow-xs flex items-center gap-1.5 transition-all"
          >
            <Plus className="w-4 h-4" />
            <span>+ Add Source Document</span>
          </button>

          {/* Region Quick-Switcher Dropdown */}
          <div className="relative">
            <select
              value={activeRegion}
              onChange={(e) => setActiveRegion(e.target.value)}
              className="bg-white hover:bg-[#FAF9F6] border border-[#E4E2DC] rounded-lg px-2.5 py-1.5 text-xs font-semibold text-[#1B1B1F] cursor-pointer focus:outline-hidden"
            >
              {regionsList.map((r) => (
                <option key={r.id} value={r.id}>
                  🌐 {r.name} ({r.country})
                </option>
              ))}
            </select>
          </div>

          {/* Sync status indicator */}
          <button
            type="button"
            onClick={() => fetchRegionSources(activeRegion)}
            title={`Last sync: ${lastSyncTime}. Click to re-fetch.`}
            className="p-1.5 rounded-lg border border-[#E4E2DC] bg-white text-[#5C5C66] hover:text-[#1B1B1F] hover:bg-[#FAF9F6] transition-colors"
          >
            <RotateCw className={`w-3.5 h-3.5 ${isRefreshing ? "animate-spin text-[#2B3A8C]" : ""}`} />
          </button>
        </div>
      </div>

      {/* 4-Region Selector Bar */}
      <div className="bg-white border border-[#E4E2DC] rounded-xl px-2.5 py-1.5 flex items-center gap-2 shadow-2xs">
        <button
          type="button"
          onClick={() => scrollRegionCarousel("left")}
          className="p-1 rounded-md text-[#5C5C66] hover:text-[#1B1B1F] hover:bg-[#F1EFEA] transition-colors shrink-0"
          title="Previous regions"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>

        <div
          ref={regionScrollContainerRef}
          className="flex-1 flex items-center gap-2.5 overflow-x-auto no-scrollbar scroll-smooth py-0.5"
        >
          {regionsList.map((r) => {
            const isActive = activeRegion === r.id;
            return (
              <button
                key={r.id}
                type="button"
                onClick={() => setActiveRegion(r.id)}
                className={`flex items-center gap-2.5 text-left transition-all shrink-0 rounded-lg px-3 py-1.5 ${
                  isActive
                    ? "border-2 border-[#2B3A8C] bg-[#EEF2FF] shadow-xs"
                    : "border border-[#E4E2DC] bg-[#FAF9F6] hover:border-[#CDC9C0] hover:bg-white"
                }`}
              >
                <span className="text-lg shrink-0">{r.badge}</span>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className={`text-xs font-bold ${isActive ? "text-[#2B3A8C]" : "text-[#1B1B1F]"}`}>
                      {r.name}
                    </span>
                    <span className="text-[10px] text-[#5C5C66]">({r.country})</span>
                  </div>
                  <div className="text-[9.5px] text-[#5C5C66] font-mono leading-none">
                    {r.docCount} instruments
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => scrollRegionCarousel("right")}
          className="p-1 rounded-md text-[#5C5C66] hover:text-[#1B1B1F] hover:bg-[#F1EFEA] transition-colors shrink-0"
          title="Next regions"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>

      {/* 3-Column Workspace Grid */}
      <div className="grid grid-cols-12 gap-3.5 h-[calc(100vh-215px)] min-h-[640px]">
            {/* ===============================================================
                COLUMN 1: REGULATORY VERSION FLOW (STAR OF THE SHOW)
            =============================================================== */}
            <div
              className={`h-full transition-all duration-300 ease-in-out ${
                isGraphFullscreen
                  ? "fixed inset-4 z-50 col-span-12 shadow-2xl"
                  : isDiffFullscreen
                  ? "hidden"
                  : isAssistantOpen
                  ? isFlowExpanded
                    ? "col-span-6"
                    : isDiffExpanded
                    ? "col-span-3"
                    : "col-span-4"
                  : isFlowExpanded
                  ? "col-span-8"
                  : isDiffExpanded
                  ? "col-span-4"
                  : "col-span-5"
              }`}
            >
              <VersionFlowDAG
                nodes={nodes}
                edges={edges}
                selectedNodeId={selectedNodeId}
                predecessorNodeId={docAId}
                onSelectNode={handleSelectDAGNode}
                pillarTitle={activePillarTitle}
                isFullscreen={isGraphFullscreen}
                onToggleFullscreen={() => setIsGraphFullscreen(!isGraphFullscreen)}
                isExpanded={isFlowExpanded}
                isShrunk={isFlowShrunk}
                onExpand={handleExpandFlow}
                onShrink={handleShrinkFlow}
              />
            </div>

            {/* ===============================================================
                COLUMN 2: DOCUMENT COMPARISON
            =============================================================== */}
            <div
              className={`h-full flex flex-col bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden transition-all duration-300 ease-in-out ${
                isDiffFullscreen
                  ? "fixed inset-4 z-50 col-span-12 shadow-2xl"
                  : isGraphFullscreen
                  ? "hidden"
                  : isAssistantOpen
                  ? isDiffExpanded
                    ? "col-span-6"
                    : isFlowExpanded
                    ? "col-span-3"
                    : "col-span-5"
                  : isDiffExpanded
                  ? "col-span-8"
                  : isFlowExpanded
                  ? "col-span-4"
                  : "col-span-7"
              }`}
            >
              {/* Card Header */}
              <div className="flex items-center justify-between px-3 py-2.5 border-b border-slate-200 bg-white shrink-0 gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <div className="w-7 h-7 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
                    <Code2 className="w-4 h-4" />
                  </div>
                  <h3 className="text-xs font-bold text-slate-900 truncate">
                    <span className={isDiffShrunk ? "hidden" : "inline"}>Document </span>Comparison
                  </h3>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  {/* Segmented Toggle: Side by Side vs Inline */}
                  <div className="flex items-center bg-slate-100 p-0.5 rounded-lg border border-slate-200 text-[11px] font-medium shrink-0">
                    <button
                      type="button"
                      onClick={() => setCompareMode("sideBySide")}
                      className={`px-2 py-0.5 rounded-md transition-all whitespace-nowrap shrink-0 ${
                        compareMode === "sideBySide"
                          ? "bg-blue-600 text-white font-semibold shadow-xs"
                          : "text-slate-600 hover:text-slate-900"
                      }`}
                    >
                      {isDiffShrunk ? "Split" : "Side by Side"}
                    </button>
                    <button
                      type="button"
                      onClick={() => setCompareMode("inline")}
                      className={`px-2 py-0.5 rounded-md transition-all whitespace-nowrap shrink-0 ${
                        compareMode === "inline"
                          ? "bg-blue-600 text-white font-semibold shadow-xs"
                          : "text-slate-600 hover:text-slate-900"
                      }`}
                    >
                      Inline
                    </button>
                  </div>

                  {/* Merged Expand/Collapse Button */}
                  <button
                    type="button"
                    onClick={isDiffExpanded ? handleShrinkDiff : handleExpandDiff}
                    title={isDiffExpanded ? "Collapse to standard view" : "Expand Document Comparison"}
                    className={`p-1.5 rounded-lg transition-colors ${
                      isDiffExpanded
                        ? "bg-blue-100 text-blue-700 font-bold"
                        : "text-slate-500 hover:text-slate-900 hover:bg-slate-100"
                    }`}
                  >
                    {isDiffExpanded ? <Shrink className="w-3.5 h-3.5" /> : <Expand className="w-3.5 h-3.5" />}
                  </button>

                  {/* Fullscreen Toggle */}
                  <button
                    type="button"
                    onClick={() => setIsDiffFullscreen((prev) => !prev)}
                    title={isDiffFullscreen ? "Exit Fullscreen" : "Fullscreen Document Comparison"}
                    className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors"
                  >
                    {isDiffFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
                  </button>

                  {/* Show AI Assistant button if currently hidden */}
                  {!isAssistantOpen && (
                    <button
                      type="button"
                      onClick={() => setIsAssistantOpen(true)}
                      title="Open AI Assistant"
                      className="ml-0.5 inline-flex items-center gap-1 text-[11px] font-semibold text-purple-700 bg-purple-50 hover:bg-purple-100 border border-purple-200 px-2 py-1 rounded-lg transition-colors shadow-2xs shrink-0"
                    >
                      <Sparkles className="w-3 h-3 text-purple-600" />
                      <span className={isDiffShrunk ? "hidden" : "inline"}>Assistant</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Version Selector Bar: Previous Version -> Updated Version */}
              <div className="px-4 py-2 bg-slate-50 border-b border-slate-200 shrink-0">
                <div className="flex items-center gap-2">
                  {/* Left Dropdown (Doc A) */}
                  <div className="flex-1 min-w-0">
                    <label className="text-[10px] uppercase font-bold text-slate-400 block mb-0.5">
                      Previous Version
                    </label>
                    <select
                      value={docAId}
                      onChange={(e) => setDocAId(e.target.value)}
                      className="w-full text-xs font-medium bg-white border border-slate-200 rounded-lg px-2 py-1 text-slate-800 truncate focus:outline-hidden"
                    >
                      {nodes.map((n) => (
                        <option key={`a-${n.id}`} value={n.id}>
                          {n.label} ({n.badge})
                        </option>
                      ))}
                    </select>
                  </div>

                  <span className="text-slate-400 font-bold shrink-0 mt-3">&rarr;</span>

                  {/* Right Dropdown (Doc B) */}
                  <div className="flex-1 min-w-0">
                    <label className="text-[10px] uppercase font-bold text-blue-600 block mb-0.5">
                      Updated Version
                    </label>
                    <select
                      value={docBId}
                      onChange={(e) => setDocBId(e.target.value)}
                      className="w-full text-xs font-semibold bg-white border border-blue-300 rounded-lg px-2 py-1 text-blue-900 truncate focus:outline-hidden"
                    >
                      {nodes.map((n) => (
                        <option key={`b-${n.id}`} value={n.id}>
                          {n.label} ({n.badge})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              {/* Synchronized Diff Body */}
              <div
                ref={diffScrollContainerRef}
                className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-50/40"
              >
                {loadingDiff ? (
                  <div className="flex flex-col items-center justify-center h-48 text-slate-400 gap-2">
                    <Loader2 className="w-5 h-5 animate-spin text-blue-600" />
                    <span className="text-xs">Computing word-level alignment...</span>
                  </div>
                ) : diffItems.length === 0 ? (
                  <div className="p-8 text-center text-xs text-slate-400 italic">
                    Select a version node in Column 1 or pick two documents to run split diff.
                  </div>
                ) : (
                  diffItems.map((item, idx) => {
                    const isHighlighted = activeCitationHighlight === item.id;
                    return (
                      <div
                        key={item.id || idx}
                        id={`diff-item-${item.id}`}
                        data-ref={item.sectionRef}
                        className={`rounded-xl border transition-all duration-300 overflow-hidden bg-white shadow-2xs ${
                          isHighlighted ? "border-amber-400 ring-2 ring-amber-300 shadow-md" : "border-slate-200"
                        }`}
                      >
                        {/* Section Header */}
                        <div className="px-3 py-1.5 bg-slate-100 border-b border-slate-200 flex items-center justify-between">
                          <span className="text-[11px] font-bold text-slate-700 tracking-tight">
                            {item.sectionRef}
                          </span>
                          {item.diffSummary && (
                            <span className="text-[10px] text-slate-500 italic truncate max-w-[200px]">
                              {item.diffSummary}
                            </span>
                          )}
                        </div>

                        {/* Diff Content View */}
                        {compareMode === "sideBySide" ? (
                          <div className="grid grid-cols-2 divide-x divide-slate-200 text-xs font-serif leading-relaxed">
                            {/* Old Column */}
                            <div className="p-3 bg-slate-50/60 text-slate-600">
                              <div className="text-[9px] uppercase font-mono font-semibold text-slate-400 mb-1">
                                Predecessor
                              </div>
                              <p className="whitespace-pre-wrap">{item.oldPara}</p>
                            </div>

                            {/* New Column with warm yellow highlight */}
                            <div className="p-3 bg-white text-slate-900">
                              <div className="text-[9px] uppercase font-mono font-semibold text-blue-600 mb-1">
                                Amended
                              </div>
                              <p className="whitespace-pre-wrap">
                                {item.wordDiff ? (
                                  item.wordDiff
                                    .filter((p) => !p.removed)
                                    .map((p, pIdx) => {
                                      if (p.added) {
                                        return (
                                          <mark
                                            key={pIdx}
                                            className="bg-amber-100/90 text-slate-900 px-1 rounded font-medium"
                                          >
                                            {p.value}
                                          </mark>
                                        );
                                      }
                                      return <span key={pIdx}>{p.value}</span>;
                                    })
                                ) : (
                                  item.newPara
                                )}
                              </p>
                            </div>
                          </div>
                        ) : (
                          /* Inline Mode with green added & red strikethrough */
                          <div className="p-3 text-xs font-serif leading-relaxed bg-white">
                            {item.wordDiff ? (
                              item.wordDiff.map((p, pIdx) => {
                                if (p.added) {
                                  return (
                                    <span
                                      key={pIdx}
                                      className="bg-emerald-100 text-emerald-900 font-medium px-0.5 rounded mx-0.5"
                                    >
                                      {p.value}
                                    </span>
                                  );
                                }
                                if (p.removed) {
                                  return (
                                    <span
                                      key={pIdx}
                                      className="bg-rose-100 text-rose-800 line-through px-0.5 rounded mx-0.5"
                                    >
                                      {p.value}
                                    </span>
                                  );
                                }
                                return <span key={pIdx}>{p.value}</span>;
                              })
                            ) : (
                              item.newPara
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </div>

              {/* Bottom "Key Change" Callout Card */}
              <div className="p-3 border-t border-slate-200 bg-white shrink-0">
                <div className="bg-indigo-50/80 border border-indigo-100 rounded-xl p-3 flex items-start gap-2.5">
                  <div className="w-6 h-6 rounded-lg bg-indigo-600 text-white flex items-center justify-center shrink-0 mt-0.5">
                    <Lightbulb className="w-3.5 h-3.5" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-[11px] font-bold text-indigo-950 uppercase tracking-wide">
                      Key Change
                    </div>
                    <p className="text-xs text-indigo-900 mt-0.5 font-medium leading-relaxed">
                      {keyChangeText ||
                        "Transition from legacy compliance rules to automated model governance, bias validation thresholds, and structured supervisory reporting."}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* ===============================================================
                COLUMN 3: AI ASSISTANT WITH REAL JIRA INTEGRATION
            =============================================================== */}
            <div
              className={`h-full flex flex-col bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden transition-all duration-300 ease-in-out ${
                isGraphFullscreen || isDiffFullscreen || !isAssistantOpen ? "hidden" : "col-span-3"
              }`}
            >
              {/* Card Header */}
              <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200 bg-white shrink-0">
                <div className="flex items-center gap-2 min-w-0">
                  <div className="w-7 h-7 rounded-lg bg-purple-50 text-purple-600 flex items-center justify-center shrink-0">
                    <Sparkles className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <h3 className="text-xs font-bold text-slate-900">AI Assistant</h3>
                      <span className="text-[9px] font-mono font-semibold text-purple-700 bg-purple-50 border border-purple-200 px-1.5 py-0.2 rounded-md truncate max-w-[120px]">
                        {nodes.find((n) => n.id === docBId)?.versionLabel || "v_target"}
                      </span>
                    </div>
                    <p className="text-[10px] text-slate-500 truncate">
                      {docBId ? `${nodes.find((n) => n.id === docBId)?.ref || docBId}` : "Grounded regulatory intelligence"}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => setIsAssistantOpen(false)}
                    title="Hide AI Assistant (can be reopened anytime)"
                    className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
                  >
                    <PanelRightClose className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Product Document Selection & Audit Toolbar */}
              <div className="px-3 py-2 bg-slate-50 border-b border-slate-200 flex flex-col gap-1.5 shrink-0">
                <div className="flex items-center justify-between gap-1">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                    Product Document:
                  </span>
                  <span className="text-[9px] font-mono font-medium text-slate-400">
                    JIRA Sync: KAN
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <select
                    value={selectedProductDocId}
                    onChange={(e) => {
                      setSelectedProductDocId(e.target.value);
                      handleAuditProductDoc(e.target.value);
                    }}
                    className="flex-1 text-[11px] bg-white border border-slate-200 rounded-lg px-2 py-1 text-slate-800 font-medium truncate focus:outline-hidden focus:ring-1 focus:ring-blue-500"
                  >
                    <option value="doc-prod-creditpro-24">Digital Credit Pro v2.4 (Conflicts / Non-Compliant)</option>
                    <option value="doc-prod-compliant-30">Sovereign Retail Loan v3.0 (Compliant Baseline)</option>
                  </select>
                  <button
                    type="button"
                    onClick={() => handleAuditProductDoc()}
                    disabled={aiLoading}
                    className="px-2.5 py-1 text-[10px] font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors whitespace-nowrap shrink-0 shadow-2xs disabled:opacity-50"
                    title="Audit selected product document against the regulatory policy"
                  >
                    Audit
                  </button>
                </div>
              </div>

              {/* Conversation & Structured Feed */}
              <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-50/30">
                {chatMessages.map((msg, idx) => (
                  <div key={idx} className="space-y-3">
                    {msg.sender === "user" ? (
                      /* User Question Bubble */
                      <div className="flex justify-end">
                        <div className="bg-blue-600 text-white text-xs font-medium rounded-2xl rounded-tr-xs px-3.5 py-2 max-w-[85%] shadow-xs">
                          {msg.text}
                        </div>
                      </div>
                    ) : (
                      /* Assistant Structured Card */
                      <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs space-y-3">
                        {/* Concise Intro Sentence */}
                        {msg.intro && (
                          <div className="text-xs text-slate-800 font-medium leading-relaxed">
                            {msg.intro}
                          </div>
                        )}

                        {/* ERROR SUMMARY BANNER - ONLY SHOWN IF SUMMARY OF REGULATORY POLICIES CONFLICT */}
                        {msg.hasConflict && msg.errorSummary && (
                          <div className="rounded-xl border border-rose-300 bg-rose-50/70 p-3.5 space-y-2.5 shadow-xs">
                            <div className="flex items-start gap-2.5">
                              <div className="w-6 h-6 rounded-lg bg-rose-600 text-white flex items-center justify-center shrink-0 mt-0.5">
                                <AlertTriangle className="w-3.5 h-3.5" />
                              </div>
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center gap-2">
                                  <span className="text-[10px] font-bold uppercase tracking-wider text-rose-800 bg-rose-100 border border-rose-200 px-2 py-0.5 rounded-md">
                                    Regulatory Policy Conflict Detected
                                  </span>
                                  <span className="text-[10px] font-mono text-rose-700">
                                    JIRA Integration Active
                                  </span>
                                </div>
                                <h4 className="text-xs font-bold text-rose-950 mt-1">
                                  AI Compliance Error Summary
                                </h4>
                                <p className="text-xs text-rose-900 mt-1 leading-relaxed font-medium">
                                  {msg.errorSummary}
                                </p>
                              </div>
                            </div>

                            {/* Consolidated Master JIRA Ticket creation button */}
                            {msg.conflicts && msg.conflicts.length > 0 && (
                              <div className="pt-2 border-t border-rose-200/80 flex items-center justify-between gap-2 flex-wrap">
                                <span className="text-[10px] text-rose-700 font-medium">
                                  {msg.conflicts.length} statutory violations found in {msg.productDocTitle || "Product Document"}
                                </span>
                                <div className="flex items-center gap-2 flex-wrap">
                                  <Link
                                    href="/impact?circular=dra-credit-2026"
                                    className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-800 bg-white hover:bg-slate-100 border border-slate-300 px-3 py-1.5 rounded-lg transition-colors shadow-2xs"
                                    title="Inspect product specifications and 4-state gap analysis in Impact Studio"
                                  >
                                    <FileSpreadsheet className="w-3.5 h-3.5 text-purple-700" />
                                    <span>View in Impact Studio →</span>
                                  </Link>
                                  {createdTickets["master"] ? (
                                    <a
                                      href={createdTickets["master"].url}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-800 bg-emerald-100 hover:bg-emerald-200 border border-emerald-300 px-3 py-1.5 rounded-lg transition-colors"
                                    >
                                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                                      <span>Created: {createdTickets["master"].key} (View in Jira ↗)</span>
                                    </a>
                                  ) : (
                                    <button
                                      type="button"
                                      disabled={creatingTicketId === "master"}
                                      onClick={() => handleCreateMasterJiraTicket(msg.conflicts!, msg.errorSummary!, msg.regPolicyTitle, msg.productDocTitle)}
                                      className="inline-flex items-center gap-1.5 text-xs font-bold text-white bg-rose-700 hover:bg-rose-800 border border-rose-800 px-3 py-1.5 rounded-lg transition-all shadow-xs disabled:opacity-50 cursor-pointer"
                                    >
                                      {creatingTicketId === "master" ? (
                                        <>
                                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                          <span>Creating in JIRA (KAN)...</span>
                                        </>
                                      ) : (
                                        <>
                                          <FolderKanban className="w-3.5 h-3.5" />
                                          <span>Create Master JIRA Ticket</span>
                                        </>
                                      )}
                                    </button>
                                  )}
                                </div>
                              </div>
                            )}
                          </div>
                        )}

                        {/* Bullet Points of Extracted Obligations or Findings */}
                        {msg.bullets && msg.bullets.length > 0 && (
                          <ul className="space-y-1.5 text-xs text-slate-700">
                            {msg.bullets.map((b, bIdx) => (
                              <li key={bIdx} className="flex items-start gap-2">
                                <span className="w-1.5 h-1.5 rounded-full bg-blue-600 mt-1.5 shrink-0" />
                                <span className="leading-snug">{b}</span>
                              </li>
                            ))}
                          </ul>
                        )}

                        {/* CONFLICT BREAKDOWN & INDIVIDUAL JIRA TICKET CREATION BUTTONS */}
                        {/* ONLY VISIBLE IF ERROR SUMMARY IS GENERATED */}
                        {msg.hasConflict && msg.conflicts && msg.conflicts.length > 0 && (
                          <div className="space-y-3 pt-1">
                            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                              Conflict Breakdown & Remediation Action Items:
                            </div>
                            {msg.conflicts.map((conf, cIdx) => {
                              const ticket = createdTickets[conf.id];
                              const isCreating = creatingTicketId === conf.id;

                              return (
                                <div
                                  key={cIdx}
                                  className="border border-slate-200 bg-slate-50/60 rounded-xl p-3 space-y-2 hover:border-slate-300 transition-colors"
                                >
                                  <div className="flex items-start justify-between gap-2">
                                    <div className="min-w-0">
                                      <div className="flex items-center gap-1.5 flex-wrap">
                                        <span className={`text-[9px] font-bold uppercase px-1.5 py-0.5 rounded ${
                                          conf.severity === "Critical"
                                            ? "bg-rose-100 text-rose-800 border border-rose-200"
                                            : "bg-amber-100 text-amber-800 border border-amber-200"
                                        }`}>
                                          {conf.severity}
                                        </span>
                                        <span className="text-[10px] font-mono font-semibold text-blue-700 bg-blue-50 px-1.5 py-0.5 rounded border border-blue-200">
                                          {conf.clauseRef}
                                        </span>
                                      </div>
                                      <h5 className="text-xs font-bold text-slate-900 mt-1">
                                        {conf.title}
                                      </h5>
                                    </div>
                                  </div>

                                  {/* Violation Details */}
                                  <div className="text-[11px] text-slate-700 bg-white p-2 rounded-lg border border-slate-200/80">
                                    <span className="font-semibold text-rose-800">Violation in Product Doc: </span>
                                    <span>{conf.productViolation}</span>
                                  </div>

                                  {/* Acceptance Criteria Checklist */}
                                  <div className="space-y-1 bg-white p-2.5 rounded-lg border border-slate-200/80">
                                    <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                                      Required Acceptance Criteria (for JIRA):
                                    </div>
                                    <ul className="space-y-1 text-[11px] text-slate-700">
                                      {conf.acceptanceCriteria.map((crit, crIdx) => (
                                        <li key={crIdx} className="flex items-start gap-1.5">
                                          <span className="text-emerald-600 font-bold text-[10px] mt-0.5">✓</span>
                                          <span className="leading-snug">{crit}</span>
                                        </li>
                                      ))}
                                    </ul>
                                  </div>

                                  {/* CREATE JIRA TICKET BUTTON - ONLY VISIBLE BECAUSE ERROR SUMMARY IS GENERATED */}
                                  <div className="pt-1 flex items-center justify-between gap-2">
                                    <span className="text-[9px] font-mono text-slate-400">
                                      Target: Atlassian Cloud [KAN]
                                    </span>
                                    {ticket ? (
                                      <a
                                        href={ticket.url}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-300 px-3 py-1.5 rounded-lg transition-colors"
                                      >
                                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                                        <span>Ticket Created: {ticket.key} ↗</span>
                                      </a>
                                    ) : (
                                      <button
                                        type="button"
                                        disabled={isCreating}
                                        onClick={() => handleCreateJiraTicket(conf, msg.errorSummary, msg.regPolicyTitle, msg.productDocTitle)}
                                        className="inline-flex items-center gap-1.5 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 border border-blue-700 px-3 py-1.5 rounded-lg transition-all shadow-xs disabled:opacity-50"
                                        title="Create JIRA issue with acceptance criteria in project KAN"
                                      >
                                        {isCreating ? (
                                          <>
                                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                            <span>Creating Ticket in JIRA...</span>
                                          </>
                                        ) : (
                                          <>
                                            <Ticket className="w-3.5 h-3.5" />
                                            <span>Create JIRA Ticket</span>
                                          </>
                                        )}
                                      </button>
                                    )}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}

                        {/* COMPLIANT STATE (ZERO CONFLICTS - NO JIRA BUTTON) */}
                        {msg.hasConflict === false && msg.productDocTitle && (
                          <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3 space-y-1.5 text-xs text-emerald-900">
                            <div className="flex items-center gap-2 font-bold text-emerald-800">
                              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                              <span>100% Compliant: Zero Regulatory Conflicts Detected</span>
                            </div>
                            <p className="text-[11px] leading-relaxed">
                              The product document matches all statutory provisions in {msg.regPolicyTitle || "the regulatory policy"}. No compliance defects found, so no JIRA remediation ticket is required.
                            </p>
                          </div>
                        )}

                        {/* Effective Date Callout */}
                        {msg.effectiveDate && (
                          <div className="text-[11px] font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg px-2.5 py-1.5 flex items-center gap-1.5">
                            <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
                            <span>{msg.effectiveDate}</span>
                          </div>
                        )}

                        {/* Sources Block with clickable chips */}
                        {msg.sources && msg.sources.length > 0 && (
                          <div className="pt-2 border-t border-slate-100">
                            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                              Sources & Citations:
                            </div>
                            <div className="flex flex-wrap gap-1.5">
                              {msg.sources.map((s, sIdx) => (
                                <button
                                  key={sIdx}
                                  type="button"
                                  onClick={() => handleScrollToCitation(s.paraId, s.ref)}
                                  className="inline-flex items-center gap-1 text-[10px] font-mono font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 px-2 py-0.5 rounded-md transition-colors"
                                  title={`Scroll to ${s.title}`}
                                >
                                  <FileText className="w-3 h-3 text-blue-500" />
                                  <span>{s.ref}</span>
                                  <ExternalLink className="w-2.5 h-2.5 text-blue-400" />
                                </button>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* Model info footer */}
                        {msg.modelUsed && (
                          <div className="text-[9px] text-slate-400 font-mono pt-1 text-right">
                            Engine: {msg.modelUsed}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                ))}

                {aiLoading && (
                  <div className="flex items-center gap-2 text-xs text-purple-700 bg-purple-50 p-3 rounded-xl border border-purple-200 animate-pulse">
                    <Loader2 className="w-4 h-4 animate-spin text-purple-600" />
                    <span>Analyzing regulatory policy vs product document with AI...</span>
                  </div>
                )}

                <div ref={chatBottomRef} />
              </div>

              {/* Quick Action Pills & Chat Input Bar */}
              <div className="p-3 border-t border-slate-200 bg-white shrink-0 space-y-2">
                {/* Quick Action Pills */}
                <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5">
                  <button
                    type="button"
                    onClick={() => handleAuditProductDoc()}
                    className="text-[11px] font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-lg px-2.5 py-1 whitespace-nowrap transition-colors flex items-center gap-1"
                  >
                    <AlertTriangle className="w-3 h-3 text-rose-600" />
                    <span>Audit Product Doc Conflicts</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const target = nodes.find((n) => n.id === docBId)?.ref || docBId;
                      handleSendChat(`Summarise key changes in ${target}`);
                    }}
                    className="text-[11px] font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded-lg px-2.5 py-1 whitespace-nowrap transition-colors"
                  >
                    Summarise changes
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const target = nodes.find((n) => n.id === docBId)?.ref || docBId;
                      handleSendChat(`What is the immediate operational and capital impact of ${target} on banks?`);
                    }}
                    className="text-[11px] font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded-lg px-2.5 py-1 whitespace-nowrap transition-colors"
                  >
                    Impact on banks
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const target = nodes.find((n) => n.id === docBId)?.ref || docBId;
                      handleSendChat(`Highlight compliance deadlines and transition schedule for ${target}`);
                    }}
                    className="text-[11px] font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded-lg px-2.5 py-1 whitespace-nowrap transition-colors"
                  >
                    Deadlines & schedule
                  </button>
                </div>

                {/* Chat Input Bar */}
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleSendChat(chatInput);
                  }}
                  className="flex items-center gap-1.5"
                >
                  <input
                    type="text"
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    placeholder="Ask a question or audit product documents..."
                    className="flex-1 text-xs bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-blue-500 font-medium"
                  />
                  <button
                    type="submit"
                    disabled={!chatInput.trim() || aiLoading}
                    className="w-8 h-8 rounded-xl bg-blue-600 hover:bg-blue-700 text-white flex items-center justify-center shrink-0 transition-colors disabled:opacity-40"
                    title="Send query"
                  >
                    <Send className="w-3.5 h-3.5" />
                  </button>
                </form>
              </div>
            </div>
          </div>

      {/* =========================================================================
          SECTION 4: "+ ADD SOURCE DOCUMENT" MODAL
      ========================================================================= */}
      <AddSourceModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        activeRegion={activeRegion}
        existingDocuments={nodes.map((n) => ({ id: n.id, title: n.label, ref: n.ref }))}
        onSuccess={(newDoc) => {
          fetchRegionSources(activeRegion, newDoc.docId, newDoc.parentDocId);
        }}
      />
    </div>
  );
}
