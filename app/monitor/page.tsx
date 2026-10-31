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
  // Navigation & Region State
  const [activeRegion, setActiveRegion] = useState<string>("SAMA");
  const [regionsList, setRegionsList] = useState<RegionCard[]>([
    { id: "SAMA", name: "SAMA", country: "Saudi Arabia", badge: "🇸🇦", docCount: 4, activePillar: "Responsible Finance & AI Governance Framework" },
    { id: "CBUAE", name: "CBUAE", country: "UAE", badge: "🇦🇪", docCount: 4, activePillar: "Retail Lending Standards & Consumer Protection" },
    { id: "RBI", name: "RBI", country: "India", badge: "🇮🇳", docCount: 10, activePillar: "IRAC & Expected Credit Loss (ECL) Framework" },
    { id: "Bank of Ghana", name: "Bank of Ghana", country: "Ghana", badge: "🇬🇭", docCount: 4, activePillar: "Digital Financial Services & Cyber Risk Norms" },
  ]);

  // Version Flow Graph State
  const [nodes, setNodes] = useState<VersionNode[]>([]);
  const [edges, setEdges] = useState<VersionEdge[]>([]);
  const [selectedNodeId, setSelectedNodeId] = useState<string>("");
  const [activePillarTitle, setActivePillarTitle] = useState<string>("");
  const [keyChangeText, setKeyChangeText] = useState<string>("");
  const [isGraphFullscreen, setIsGraphFullscreen] = useState<boolean>(false);

  // Comparison State
  const [compareMode, setCompareMode] = useState<"sideBySide" | "inline">("sideBySide");
  const [docAId, setDocAId] = useState<string>("");
  const [docBId, setDocBId] = useState<string>("");
  const [diffItems, setDiffItems] = useState<AlignedDiffItem[]>([]);
  const [loadingDiff, setLoadingDiff] = useState<boolean>(false);

  // AI Assistant State
  const [chatMessages, setChatMessages] = useState<
    Array<{
      sender: "user" | "assistant";
      text?: string;
      intro?: string;
      bullets?: string[];
      effectiveDate?: string;
      sources?: Array<{ id: string; ref: string; title: string; docId: string; paraId?: string }>;
      modelUsed?: string;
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
        // If comparing real Supabase docs (e.g. RBI or custom uploaded)
        if (docAId.startsWith("doc-") && docBId.startsWith("doc-")) {
          const compRes = await fetch(`/api/compare?baseDoc=${encodeURIComponent(docAId)}&targetDoc=${encodeURIComponent(docBId)}&mode=replacement`);
          const compData = await compRes.json();

          if (!ignore && compData.alignments && compData.alignments.length > 0) {
            const items: AlignedDiffItem[] = compData.alignments.map((a: any) => ({
              id: a.targetParaId || a.id,
              sectionRef: a.targetRef ? `Section ${a.targetRef}` : "Regulatory Clause",
              oldPara: a.beforeSpan,
              newPara: a.afterSpan,
              diffSummary: a.diffSummary,
              wordDiff: a.wordDiff || Diff.diffWordsWithSpace(a.beforeSpan || "", a.afterSpan || ""),
            }));
            setDiffItems(items);
            setLoadingDiff(false);
            return;
          }
        }

        // Otherwise load region sample diffs from /api/sources
        const srcRes = await fetch(`/api/sources?region=${encodeURIComponent(activeRegion)}`);
        const srcData = await srcRes.json();
        if (!ignore) {
          const samples: AlignedDiffItem[] = (srcData.sampleDiffs || []).map((s: any) => ({
            id: s.id,
            sectionRef: s.sectionRef,
            oldPara: s.oldPara,
            newPara: s.newPara,
            diffSummary: s.diffSummary,
            wordDiff: Diff.diffWordsWithSpace(s.oldPara || "", s.newPara || ""),
          }));

          if (samples.length === 0) {
            // fallback synthetic pair
            samples.push({
              id: "fallback-diff-1",
              sectionRef: "4. Use of AI in Credit Decisioning",
              oldPara: "Licensed financial institutions may utilize statistical scorecards for credit scoring, provided underlying rules are documented and reviewed biennially by the risk function.",
              newPara: "Licensed financial institutions using Artificial Intelligence or Machine Learning algorithms for credit decisioning shall maintain human-in-the-loop oversight, full model explainability, bias testing across protected demographic classes, and quarterly validation reports.",
              diffSummary: "Mandates human-in-the-loop oversight, bias testing, and quarterly reports for AI underwriting.",
              wordDiff: Diff.diffWordsWithSpace(
                "Licensed financial institutions may utilize statistical scorecards for credit scoring, provided underlying rules are documented and reviewed biennially by the risk function.",
                "Licensed financial institutions using Artificial Intelligence or Machine Learning algorithms for credit decisioning shall maintain human-in-the-loop oversight, full model explainability, bias testing across protected demographic classes, and quarterly validation reports."
              ),
            });
          }
          setDiffItems(samples);
          setLoadingDiff(false);
        }
      } catch (err) {
        console.error("Diff load error:", err);
        if (!ignore) setLoadingDiff(false);
      }
    };

    loadDiff();

    return () => {
      ignore = true;
    };
  }, [docAId, docBId, activeRegion]);

  // Trigger initial AI conversation query when document pair changes
  useEffect(() => {
    if (!docAId || !docBId) return;

    let ignore = false;
    const loadAiAssistantInitial = async () => {
      setAiLoading(true);
      try {
        const docBNode = nodes.find((n) => n.id === docBId);
        const query =
          activeRegion === "SAMA"
            ? "What are the new requirements for AI in credit decisioning?"
            : activeRegion === "CBUAE"
            ? "What are the new retail lending standards for Open Finance?"
            : activeRegion === "Bank of Ghana"
            ? "What are the new caps and algorithmic governance rules for digital nano-lending?"
            : `What are the key obligations and changes in ${docBNode?.ref || docBId}?`;

        const res = await fetch("/api/assistant/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            prompt: query,
            docAId,
            docBId,
            region: activeRegion,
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
  }, [docAId, docBId, activeRegion, nodes]);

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
  const handleSendChat = async (promptText: string) => {
    const query = promptText.trim();
    if (!query || aiLoading) return;

    setChatMessages((prev) => [...prev, { sender: "user", text: query }]);
    setChatInput("");
    setAiLoading(true);

    try {
      const res = await fetch("/api/assistant/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt: query,
          docAId,
          docBId,
          region: activeRegion,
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
    <div className="flex h-screen w-screen overflow-hidden bg-slate-100 font-sans text-slate-900 select-none">
      {/* =========================================================================
          SECTION 2A: LEFT SIDEBAR (w-56, Deep Navy #111633, text #F8FAFC)
      ========================================================================= */}
      <aside className="w-56 bg-[#111633] text-[#F8FAFC] flex flex-col shrink-0 border-r border-[#1B224B] z-20">
        {/* Brand Header */}
        <div className="p-4 border-b border-[#1B224B]/80 flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-blue-600 text-white flex items-center justify-center font-bold shadow-md shrink-0">
            <Shield className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <h1 className="font-bold text-xs tracking-tight text-[#F8FAFC] leading-snug">
              Regulatory Change
            </h1>
            <div className="text-[10px] text-blue-300 font-medium">Impact Agent</div>
          </div>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 px-3 py-4 space-y-1.5">
          <Link
            href="/monitor"
            className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold bg-[#252D5C] text-white shadow-xs"
          >
            <div className="w-2 h-2 rounded-full bg-blue-400" />
            <span>Monitor & Explore</span>
          </Link>

          <Link
            href="/library"
            className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-slate-300 hover:text-white hover:bg-[#1B224B] transition-colors"
          >
            <BookOpen className="w-3.5 h-3.5 text-slate-400" />
            <span>Regulatory Library</span>
          </Link>

          <Link
            href="/impact"
            className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-slate-300 hover:text-white hover:bg-[#1B224B] transition-colors"
          >
            <Share2 className="w-3.5 h-3.5 text-slate-400" />
            <span>Insights</span>
          </Link>

          <Link
            href="/admin/pipeline"
            className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-slate-300 hover:text-white hover:bg-[#1B224B] transition-colors"
          >
            <Settings className="w-3.5 h-3.5 text-slate-400" />
            <span>Settings</span>
          </Link>
        </nav>

        {/* Bottom Sync Status Footer */}
        <div className="p-3.5 border-t border-[#1B224B] bg-[#0C1026] text-xs">
          <div className="flex items-center justify-between mb-1">
            <span className="flex items-center gap-1.5 text-[11px] text-slate-400 font-medium">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span>Last Updated</span>
            </span>
            <button
              type="button"
              onClick={() => fetchRegionSources(activeRegion)}
              title="Re-fetch active documents from Supabase"
              className="p-1 rounded text-slate-400 hover:text-white hover:bg-[#1B224B] transition-colors"
            >
              <RotateCw className={`w-3.5 h-3.5 ${isRefreshing ? "animate-spin text-blue-400" : ""}`} />
            </button>
          </div>
          <div className="font-mono text-[10px] text-slate-300 truncate tracking-tight">
            {lastSyncTime}
          </div>
        </div>
      </aside>

      {/* =========================================================================
          MAIN CONTAINER (TOP HEADER + 4-REGION BAR + 3-COLUMN WORKSPACE)
      ========================================================================= */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden bg-slate-50">
        {/* =====================================================================
            SECTION 2B: TOP HEADER & 4-REGION CAROUSEL BAR
        ===================================================================== */}
        <header className="bg-white border-b border-slate-200 px-6 py-2.5 shrink-0 shadow-2xs">
          {/* Header Row */}
          <div className="flex items-center justify-between gap-4 pb-2.5 border-b border-slate-100">
            {/* Left Title & Breadcrumbs */}
            <div>
              <div className="flex items-center gap-2 text-[11px] text-slate-500 mb-0.5">
                <Link href="/" className="hover:text-blue-600 transition-colors flex items-center gap-1 font-medium">
                  ← Back to Dashboard
                </Link>
                <span>/</span>
                <span className="font-semibold text-slate-700">Monitor & Explore</span>
              </div>
              <h2 className="text-lg font-bold text-slate-900 tracking-tight leading-tight">
                Regulatory Change Impact Agent
              </h2>
              <p className="text-[11px] text-slate-500">
                Understand, compare and assess the impact of regulatory changes across regions.
              </p>
            </div>

            {/* Right Controls */}
            <div className="flex items-center gap-3">
              {/* + Add Source Document Button */}
              <button
                type="button"
                onClick={() => setIsAddModalOpen(true)}
                className="bg-blue-600 hover:bg-blue-700 text-white font-semibold px-3.5 py-1.5 rounded-xl text-xs shadow-xs flex items-center gap-1.5 transition-all"
              >
                <Plus className="w-4 h-4" />
                <span>+ Add Source Document</span>
              </button>

              {/* Region Quick-Switcher Dropdown */}
              <div className="relative">
                <select
                  value={activeRegion}
                  onChange={(e) => setActiveRegion(e.target.value)}
                  className="bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-xl px-3 py-1.5 text-xs font-semibold text-slate-800 cursor-pointer focus:outline-hidden"
                >
                  {regionsList.map((r) => (
                    <option key={r.id} value={r.id}>
                      🌐 {r.name} ({r.country})
                    </option>
                  ))}
                </select>
              </div>

              {/* Notification Bell */}
              <button
                type="button"
                className="relative p-2 rounded-xl text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition-colors"
                title="Notifications"
              >
                <Bell className="w-4 h-4" />
                <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-rose-500 ring-2 ring-white" />
              </button>

              {/* User Avatar */}
              <div
                className="w-8 h-8 rounded-xl bg-gradient-to-tr from-indigo-600 to-blue-500 text-white flex items-center justify-center font-bold text-xs shadow-xs"
                title="Super Principal (SP)"
              >
                SP
              </div>
            </div>
          </div>

          {/* 4-Region Selector Bar (Horizontal Flex with < and > arrows) */}
          <div className="flex items-center gap-2 pt-2">
            <button
              type="button"
              onClick={() => scrollRegionCarousel("left")}
              className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors shrink-0"
              title="Previous regions"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            <div
              ref={regionScrollContainerRef}
              className="flex-1 flex items-center gap-3 overflow-x-auto no-scrollbar scroll-smooth py-0.5"
            >
              {regionsList.map((r) => {
                const isActive = activeRegion === r.id;
                return (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => setActiveRegion(r.id)}
                    className={`flex items-center gap-3 text-left transition-all shrink-0 ${
                      isActive
                        ? "border-2 border-blue-500 bg-blue-50/40 shadow-xs rounded-xl px-4 py-2"
                        : "border border-slate-200 bg-white hover:border-slate-300 rounded-xl px-4 py-2 hover:bg-slate-50"
                    }`}
                  >
                    <span className="text-xl shrink-0">{r.badge}</span>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className={`text-xs font-bold ${isActive ? "text-blue-700" : "text-slate-900"}`}>
                          {r.name}
                        </span>
                        <span className="text-[10px] text-slate-500">({r.country})</span>
                      </div>
                      <div className="text-[10px] text-slate-400 font-mono">
                        {r.docCount} regulatory instruments
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => scrollRegionCarousel("right")}
              className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors shrink-0"
              title="Next regions"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* =====================================================================
            SECTION 3: THREE-COLUMN WORKSPACE GRID
            (grid-cols-12 gap-4 h-[calc(100vh-210px)] p-4)
        ===================================================================== */}
        <main className="flex-1 p-4 overflow-hidden">
          <div className="grid grid-cols-12 gap-4 h-[calc(100vh-210px)]">
            {/* ===============================================================
                COLUMN 1: REGULATORY VERSION FLOW (col-span-4)
            =============================================================== */}
            <div className={`col-span-4 h-full ${isGraphFullscreen ? "fixed inset-4 z-50 col-span-12" : ""}`}>
              <VersionFlowDAG
                nodes={nodes}
                edges={edges}
                selectedNodeId={selectedNodeId}
                onSelectNode={handleSelectDAGNode}
                pillarTitle={activePillarTitle}
                isFullscreen={isGraphFullscreen}
                onToggleFullscreen={() => setIsGraphFullscreen(!isGraphFullscreen)}
              />
            </div>

            {/* ===============================================================
                COLUMN 2: DOCUMENT COMPARISON (col-span-4)
            =============================================================== */}
            <div className="col-span-4 h-full flex flex-col bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
              {/* Card Header */}
              <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200 bg-white shrink-0">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center">
                    <Code2 className="w-4 h-4" />
                  </div>
                  <h3 className="text-xs font-bold text-slate-900">Document Comparison</h3>
                </div>

                {/* Segmented Toggle: Side by Side vs Inline */}
                <div className="flex items-center bg-slate-100 p-0.5 rounded-lg border border-slate-200 text-[11px] font-medium">
                  <button
                    type="button"
                    onClick={() => setCompareMode("sideBySide")}
                    className={`px-2.5 py-1 rounded-md transition-all ${
                      compareMode === "sideBySide"
                        ? "bg-blue-600 text-white font-semibold shadow-xs"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    Side by Side
                  </button>
                  <button
                    type="button"
                    onClick={() => setCompareMode("inline")}
                    className={`px-2.5 py-1 rounded-md transition-all ${
                      compareMode === "inline"
                        ? "bg-blue-600 text-white font-semibold shadow-xs"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    Inline
                  </button>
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
                COLUMN 3: AI ASSISTANT (col-span-4)
            =============================================================== */}
            <div className="col-span-4 h-full flex flex-col bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
              {/* Card Header */}
              <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200 bg-white shrink-0">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-lg bg-purple-50 text-purple-600 flex items-center justify-center">
                    <Sparkles className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-xs font-bold text-slate-900">AI Assistant</h3>
                    <p className="text-[10px] text-slate-500">Grounded regulatory extraction</p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 text-[11px] font-mono text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  <span>Online (Ollama Local)</span>
                </div>
              </div>

              {/* Conversation & Structured Feed */}
              <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-50/30">
                {chatMessages.map((msg, idx) => (
                  <div key={idx} className="space-y-2">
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

                        {/* Bullet Points of Extracted Obligations */}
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
                    <span>Extracting grounded regulatory obligations...</span>
                  </div>
                )}
              </div>

              {/* Quick Action Pills & Chat Input Bar */}
              <div className="p-3 border-t border-slate-200 bg-white shrink-0 space-y-2">
                {/* Quick Action Pills */}
                <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5">
                  <button
                    type="button"
                    onClick={() => handleSendChat("Summarise key changes between selected circular versions")}
                    className="text-[11px] font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded-lg px-2.5 py-1 whitespace-nowrap transition-colors"
                  >
                    Summarise changes
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSendChat("What is the immediate operational and capital impact on banks?")}
                    className="text-[11px] font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded-lg px-2.5 py-1 whitespace-nowrap transition-colors"
                  >
                    Impact on banks
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSendChat("Highlight compliance deadlines and transition schedule")}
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
                    placeholder="Ask a question about the regulations..."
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
        </main>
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
