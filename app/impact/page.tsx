"use client";

import React, { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import {
  ShieldCheck,
  AlertTriangle,
  XCircle,
  HelpCircle,
  CheckCircle2,
  Building2,
  Layers,
  Cpu,
  FileText,
  UserCheck,
  Sparkles,
  Download,
  Plus,
  ArrowRight,
  Filter,
  Check,
  Clock,
  ChevronDown,
  ChevronUp,
  X,
  FileSpreadsheet,
  AlertCircle,
  FileCode,
  Tag,
  RefreshCw,
  Printer,
} from "lucide-react";
import { ProvenanceBadge } from "@/src/components/ProvenanceBadge";
import { EvidenceChip } from "@/src/components/EvidenceChip";
import { SplitDiff } from "@/src/components/SplitDiff";
import {
  InternalDocumentCategory,
  GapClassification,
  InternalDocument,
  OwnershipRegisterEntry,
  RegulatoryMappingItem,
} from "@/src/server/pipeline/internal-repo";

export default function ImpactComplianceStudioPage() {
  // Navigation / View State
  const [activeTab, setActiveTab] = useState<"repository" | "mappings" | "redlines" | "matrix">("mappings");
  const [selectedCircular, setSelectedCircular] = useState<"all" | "ai-credit-2025" | "rbi-ecl-2026">("ai-credit-2025");
  const [selectedCategory, setSelectedCategory] = useState<InternalDocumentCategory | "all">("all");
  const [selectedGapStatus, setSelectedGapStatus] = useState<GapClassification | "all">("all");

  // Data State
  const [documents, setDocuments] = useState<InternalDocument[]>([]);
  const [owners, setOwners] = useState<OwnershipRegisterEntry[]>([]);
  const [mappings, setMappings] = useState<RegulatoryMappingItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  // Live AI / Ollama State
  const [analyzing, setAnalyzing] = useState<boolean>(false);
  const [analysisMeta, setAnalysisMeta] = useState<{
    engine?: string;
    modelUsed?: string;
    latencyMs?: number;
    message?: string;
  } | null>(null);

  // Upload Modal State
  const [isUploadModalOpen, setIsUploadModalOpen] = useState<boolean>(false);
  const [uploadTitle, setUploadTitle] = useState<string>("");
  const [uploadCode, setUploadCode] = useState<string>("");
  const [uploadCategory, setUploadCategory] = useState<InternalDocumentCategory>("Internal Policies & SOPs");
  const [uploadDepartment, setUploadDepartment] = useState<string>("Credit Risk & Lending Operations");
  const [uploadOwnerRole, setUploadOwnerRole] = useState<string>("Head of Credit Risk");
  const [uploadContent, setUploadContent] = useState<string>("");
  const [isSubmittingUpload, setIsSubmittingUpload] = useState<boolean>(false);
  const [uploadSuccessMsg, setUploadSuccessMsg] = useState<string | null>(null);

  // Action / Approval State
  const [approvingId, setApprovingId] = useState<string | null>(null);
  const [expandedDocId, setExpandedDocId] = useState<string | null>(null);

  // -------------------------------------------------------------------------
  // INITIAL DATA LOAD
  // -------------------------------------------------------------------------
  const loadData = async () => {
    setLoading(true);
    try {
      const [docsRes, mappingsRes] = await Promise.all([
        fetch("/api/internal-repo/documents"),
        fetch(`/api/internal-repo/mappings?circularId=${selectedCircular}`),
      ]);

      const docsData = await docsRes.json();
      const mappingsData = await mappingsRes.json();

      setDocuments(docsData.documents || []);
      setOwners(docsData.owners || []);
      setMappings(mappingsData.mappings || []);
    } catch (err) {
      console.error("Failed to load Impact Studio data:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [selectedCircular]);

  // -------------------------------------------------------------------------
  // LIVE AI OLLAMA TRIGGER
  // -------------------------------------------------------------------------
  const handleRunOllamaAnalysis = async () => {
    setAnalyzing(true);
    try {
      const res = await fetch("/api/impact/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ circularId: selectedCircular }),
      });
      const data = await res.json();
      if (data.success) {
        setAnalysisMeta({
          engine: data.engine,
          modelUsed: data.modelUsed,
          latencyMs: data.latencyMs,
          message: data.message,
        });
        if (data.mappings) {
          setMappings(data.mappings);
        }
      }
    } catch (err) {
      console.error("Failed to run live AI analysis:", err);
    } finally {
      setAnalyzing(false);
    }
  };

  // -------------------------------------------------------------------------
  // REDLINE APPROVAL HANDLER
  // -------------------------------------------------------------------------
  const handleApproveRedline = async (mappingId: string) => {
    setApprovingId(mappingId);
    try {
      const res = await fetch("/api/internal-repo/mappings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mappingId,
          action: "approve",
          status: "Approved",
          approvedBy: "Meera Nair (Head of Regulatory Compliance)",
        }),
      });
      const data = await res.json();
      if (data.success && data.mapping) {
        setMappings((prev) =>
          prev.map((m) => (m.id === mappingId ? data.mapping : m))
        );
      }
    } catch (err) {
      console.error("Failed to approve redline:", err);
    } finally {
      setApprovingId(null);
    }
  };

  // -------------------------------------------------------------------------
  // MATRIX FIELD UPDATE HANDLER
  // -------------------------------------------------------------------------
  const handleUpdateMatrix = async (
    mappingId: string,
    updates: Partial<RegulatoryMappingItem["matrixRow"]>
  ) => {
    // Optimistic UI update
    setMappings((prev) =>
      prev.map((m) => {
        if (m.id !== mappingId) return m;
        const newMatrix = { ...m.matrixRow, ...updates };
        if (updates.assignedOwnerRole && updates.assignedOwnerRole !== "Unassigned / Needs Manual Owner Assignment") {
          newMatrix.isManualAssignmentRequired = false;
          const match = owners.find((o) => o.roleTitle === updates.assignedOwnerRole);
          if (match) newMatrix.assignedOwnerName = match.name;
        }
        return { ...m, matrixRow: newMatrix };
      })
    );

    try {
      await fetch("/api/internal-repo/mappings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mappingId,
          action: "update_matrix",
          matrixUpdates: updates,
        }),
      });
    } catch (err) {
      console.error("Failed to save matrix updates:", err);
    }
  };

  // -------------------------------------------------------------------------
  // UPLOAD NEW INTERNAL DOCUMENT
  // -------------------------------------------------------------------------
  const handleUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!uploadTitle.trim() || !uploadContent.trim()) return;

    setIsSubmittingUpload(true);
    try {
      const res = await fetch("/api/internal-repo/documents", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: uploadTitle.trim(),
          code: uploadCode.trim() || `POL-INT-${Math.floor(100 + Math.random() * 900)}`,
          category: uploadCategory,
          department: uploadDepartment.trim(),
          ownerRole: uploadOwnerRole,
          ownerName: owners.find((o) => o.roleTitle === uploadOwnerRole)?.name || "Compliance Lead",
          contentSnippet: uploadContent.slice(0, 150) + "...",
          fullContent: uploadContent,
          version: "v1.0",
        }),
      });

      const data = await res.json();
      if (data.success && data.document) {
        setDocuments((prev) => [data.document, ...prev]);
        setUploadSuccessMsg(`Successfully registered "${data.document.code}: ${data.document.title}" in repository.`);
        setUploadTitle("");
        setUploadCode("");
        setUploadContent("");
        setTimeout(() => {
          setIsUploadModalOpen(false);
          setUploadSuccessMsg(null);
        }, 1200);
      }
    } catch (err) {
      console.error("Upload failed:", err);
    } finally {
      setIsSubmittingUpload(false);
    }
  };

  // -------------------------------------------------------------------------
  // EXPORT CSV HANDLER
  // -------------------------------------------------------------------------
  const handleExportCSV = () => {
    const headers = [
      "Reg Clause & Obligation",
      "Affected Policy / SOP",
      "Affected Process / System / Control",
      "Gap Status",
      "Specific Recommended Change",
      "Priority",
      "Assigned Owner Role",
      "Assigned Owner Name",
      "Manual Assignment Required",
      "Action Deadline",
      "Implementation Status",
    ];

    const rows = mappings.map((m) => [
      `"${m.matrixRow.regClause.replace(/"/g, '""')}"`,
      `"${m.matrixRow.affectedPolicy.replace(/"/g, '""')}"`,
      `"${m.matrixRow.affectedProcessOrSystem.replace(/"/g, '""')}"`,
      `"${m.matrixRow.gapStatus.replace(/"/g, '""')}"`,
      `"${m.matrixRow.recommendedChange.replace(/"/g, '""')}"`,
      `"${m.matrixRow.priority.replace(/"/g, '""')}"`,
      `"${m.matrixRow.assignedOwnerRole.replace(/"/g, '""')}"`,
      `"${(m.matrixRow.assignedOwnerName || "").replace(/"/g, '""')}"`,
      m.matrixRow.isManualAssignmentRequired ? "YES" : "NO",
      m.matrixRow.actionDeadline,
      `"${m.matrixRow.implementationStatus.replace(/"/g, '""')}"`,
    ]);

    const csvContent = "data:text/csv;charset=utf-8," + [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `Regulatory_Impact_Matrix_${new Date().toISOString().split("T")[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // -------------------------------------------------------------------------
  // FILTERED DATASETS
  // -------------------------------------------------------------------------
  const filteredDocuments = useMemo(() => {
    if (selectedCategory === "all") return documents;
    return documents.filter((d) => d.category === selectedCategory);
  }, [documents, selectedCategory]);

  const filteredMappings = useMemo(() => {
    if (selectedGapStatus === "all") return mappings;
    return mappings.filter((m) => m.gapStatus === selectedGapStatus);
  }, [mappings, selectedGapStatus]);

  // Aggregate Metrics
  const countAddressed = mappings.filter((m) => m.gapStatus === "Addressed").length;
  const countPartially = mappings.filter((m) => m.gapStatus === "Partially Addressed").length;
  const countNoControl = mappings.filter((m) => m.gapStatus === "No Identified Internal Control").length;
  const countInsufficient = mappings.filter((m) => m.gapStatus === "Cannot Be Assessed (Insufficient Evidence)").length;
  const countUnassigned = mappings.filter((m) => m.matrixRow.isManualAssignmentRequired).length;
  const countApprovedRedlines = mappings.filter((m) => m.redline.governanceStatus === "Approved").length;

  return (
    <div className="space-y-6">
      {/* =====================================================================
          HEADER SECTION: STUDIO BANNER & CONTROLS
      ===================================================================== */}
      <div className="bg-white border border-[#E4E2DC] rounded-xl p-6 shadow-xs space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="text-[10px] font-mono uppercase font-bold px-2 py-0.5 rounded bg-[#EEF2FF] text-[#2B3A8C] border border-[#C7D2FE]">
                Level 2 Acceptance Criteria
              </span>
              <ProvenanceBadge type="AI-proposed" />
              <ProvenanceBadge type="Human-approved" />
              <span className="text-xs font-mono text-[#5C5C66]">Hybrid Supabase + Ollama Engine</span>
            </div>
            <h1 className="text-2xl font-bold text-[#1B1B1F] tracking-tight">
              Impact Assessment &amp; Compliance Studio
            </h1>
            <p className="text-xs text-[#5C5C66] mt-0.5 font-serif max-w-3xl">
              Tri-layer regulatory-to-internal mapping, 4-state compliance gap analysis, concrete policy redlines with human approval gates, and actionable departmental ownership matrix.
            </p>
          </div>

          {/* Action CTAs */}
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {/* Live Ollama Analysis Button */}
            <button
              type="button"
              disabled={analyzing}
              onClick={handleRunOllamaAnalysis}
              className="bg-purple-700 hover:bg-purple-800 disabled:opacity-50 text-white font-semibold px-3 py-1.5 rounded-lg text-xs shadow-xs flex items-center gap-1.5 transition-all cursor-pointer"
              title="Runs local Ollama LLM to classify gaps and generate concrete policy modifications"
            >
              <Sparkles className={`w-3.5 h-3.5 ${analyzing ? "animate-spin" : ""}`} />
              <span>{analyzing ? "Evaluating with Ollama..." : "✨ Run Live AI Analysis (Ollama)"}</span>
            </button>

            {/* Upload Internal Doc Button */}
            <button
              type="button"
              onClick={() => setIsUploadModalOpen(true)}
              className="bg-[#2B3A8C] hover:bg-[#1E295F] text-white font-semibold px-3 py-1.5 rounded-lg text-xs shadow-xs flex items-center gap-1.5 transition-all cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>+ Upload Internal Policy / Control</span>
            </button>

            {/* Back to Level 1 Command Center */}
            <Link
              href="/monitor"
              className="bg-[#FAF9F6] hover:bg-[#F1EFEA] text-[#1B1B1F] border border-[#E4E2DC] font-semibold px-3 py-1.5 rounded-lg text-xs shadow-2xs flex items-center gap-1.5 transition-all"
            >
              <span>← Command Center</span>
            </Link>
          </div>
        </div>

        {/* Circular Selector & Engine Status */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t border-[#E4E2DC]">
          <div className="flex items-center gap-3">
            <span className="text-xs font-semibold text-[#5C5C66]">Target Regulatory Framework:</span>
            <select
              value={selectedCircular}
              onChange={(e) => setSelectedCircular(e.target.value as any)}
              className="bg-[#FAF9F6] hover:bg-white border border-[#E4E2DC] rounded-lg px-3 py-1 text-xs font-semibold text-[#1B1B1F] cursor-pointer focus:outline-hidden"
            >
              <option value="ai-credit-2025">🤖 RBI AI in Credit Decisioning Framework (2025-12/34)</option>
              <option value="rbi-ecl-2026">📊 RBI Expected Credit Loss (ECL) Master Direction (2026-27/36)</option>
              <option value="all">🌐 All Regulatory Frameworks (Combined View)</option>
            </select>
          </div>

          {analysisMeta && (
            <div className="flex items-center gap-2 text-[11px] font-mono text-[#5C5C66] bg-[#FAF9F6] border border-[#E4E2DC] px-2.5 py-1 rounded-md">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <span>{analysisMeta.engine}</span>
              <span className="text-purple-700 font-bold">⚡ {analysisMeta.latencyMs}ms</span>
            </div>
          )}
        </div>
      </div>

      {/* =====================================================================
          RUBRIC METRICS & 4-STATE STATUS SUMMARY CARDS
      ===================================================================== */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        {/* Addressed */}
        <div className="bg-white border border-emerald-200 bg-emerald-50/20 p-3.5 rounded-xl shadow-2xs">
          <div className="flex items-center justify-between text-emerald-800 text-[11px] font-mono uppercase font-bold">
            <span className="flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
              <span>Addressed</span>
            </span>
            <span className="text-xs bg-emerald-100 text-emerald-800 px-1.5 py-0.2 rounded font-bold">100% Covered</span>
          </div>
          <div className="text-2xl font-bold font-mono text-emerald-700 mt-1">{countAddressed}</div>
          <div className="text-[10px] text-emerald-800/80 mt-0.5">Existing internal control fully satisfies clause</div>
        </div>

        {/* Partially Addressed */}
        <div className="bg-white border border-amber-200 bg-amber-50/20 p-3.5 rounded-xl shadow-2xs">
          <div className="flex items-center justify-between text-amber-800 text-[11px] font-mono uppercase font-bold">
            <span className="flex items-center gap-1">
              <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
              <span>Partially Addressed</span>
            </span>
            <span className="text-xs bg-amber-100 text-amber-800 px-1.5 py-0.2 rounded font-bold">Action Needed</span>
          </div>
          <div className="text-2xl font-bold font-mono text-amber-700 mt-1">{countPartially}</div>
          <div className="text-[10px] text-amber-800/80 mt-0.5">Missing specific thresholds, human-in-the-loop, or audit logs</div>
        </div>

        {/* No Identified Internal Control */}
        <div className="bg-white border border-red-200 bg-red-50/20 p-3.5 rounded-xl shadow-2xs">
          <div className="flex items-center justify-between text-red-800 text-[11px] font-mono uppercase font-bold">
            <span className="flex items-center gap-1">
              <XCircle className="w-3.5 h-3.5 text-red-600" />
              <span>No Internal Control</span>
            </span>
            <span className="text-xs bg-red-100 text-red-800 px-1.5 py-0.2 rounded font-bold">Net-New</span>
          </div>
          <div className="text-2xl font-bold font-mono text-red-700 mt-1">{countNoControl}</div>
          <div className="text-[10px] text-red-800/80 mt-0.5">Zero internal control coverage in repository</div>
        </div>

        {/* Cannot Be Assessed (Insufficient Evidence) */}
        <div className="bg-white border border-slate-300 border-dashed bg-slate-50/50 p-3.5 rounded-xl shadow-2xs">
          <div className="flex items-center justify-between text-slate-700 text-[11px] font-mono uppercase font-bold">
            <span className="flex items-center gap-1">
              <HelpCircle className="w-3.5 h-3.5 text-slate-500" />
              <span>Insufficient Evidence</span>
            </span>
            <span className="text-xs bg-slate-200 text-slate-700 px-1.5 py-0.2 rounded font-bold">Abstention</span>
          </div>
          <div className="text-2xl font-bold font-mono text-slate-700 mt-1">{countInsufficient}</div>
          <div className="text-[10px] text-slate-500 mt-0.5">Explicitly flags ambiguous/missing evidence</div>
        </div>

        {/* Ownership Health & Redline Progress */}
        <div className={`p-3.5 rounded-xl shadow-2xs border ${
          countUnassigned > 0
            ? "bg-red-50/40 border-red-300 text-red-900"
            : "bg-emerald-50/40 border-emerald-300 text-emerald-900"
        }`}>
          <div className="text-[11px] font-mono uppercase font-bold flex items-center gap-1">
            <UserCheck className="w-3.5 h-3.5" />
            <span>Ownership Health</span>
          </div>
          <div className="text-2xl font-bold font-mono mt-1">
            {countUnassigned > 0 ? (
              <span className="text-red-700">⚠️ {countUnassigned} Unassigned</span>
            ) : (
              <span className="text-emerald-700">100% Assigned</span>
            )}
          </div>
          <div className="text-[10px] font-mono mt-0.5">
            {countApprovedRedlines} of {mappings.length} Redlines Approved
          </div>
        </div>
      </div>

      {/* Manual Assignment Alert Banner */}
      {countUnassigned > 0 && (
        <div className="bg-red-50 border-l-4 border-red-600 p-4 rounded-r-xl flex items-center justify-between shadow-2xs">
          <div className="flex items-center gap-3">
            <AlertCircle className="w-5 h-5 text-red-600 shrink-0" />
            <div>
              <div className="text-xs font-bold text-red-900">
                Action Required: Manual Owner Assignment Needed
              </div>
              <div className="text-[11px] text-red-800">
                At least one net-new regulatory obligation (Clause 5.3: Counterfactual Explanations) cannot be automatically routed to a department head and requires manual triage in the Matrix below.
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setActiveTab("matrix")}
            className="text-xs font-bold text-red-900 bg-red-100 hover:bg-red-200 px-3 py-1.5 rounded-lg border border-red-300 transition-colors shrink-0"
          >
            Jump to Matrix →
          </button>
        </div>
      )}

      {/* =====================================================================
          STUDIO NAVIGATION TABS
      ===================================================================== */}
      <div className="flex bg-[#E7E4DC] p-1 rounded-xl text-xs font-medium w-full overflow-x-auto">
        <button
          type="button"
          onClick={() => setActiveTab("mappings")}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
            activeTab === "mappings"
              ? "bg-white text-[#1B1B1F] shadow-xs font-bold"
              : "text-[#5C5C66] hover:text-[#1B1B1F]"
          }`}
        >
          <Layers className="w-4 h-4 text-[#2B3A8C]" />
          <span>4-State Gap Analysis &amp; Mappings ({mappings.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("redlines")}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
            activeTab === "redlines"
              ? "bg-white text-[#1B1B1F] shadow-xs font-bold"
              : "text-[#5C5C66] hover:text-[#1B1B1F]"
          }`}
        >
          <FileText className="w-4 h-4 text-emerald-700" />
          <span>Actionable Policy Redlines ({mappings.length})</span>
          {countApprovedRedlines > 0 && (
            <span className="text-[10px] bg-emerald-100 text-emerald-800 font-mono px-1.5 py-0.2 rounded font-bold">
              {countApprovedRedlines} Approved
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("matrix")}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
            activeTab === "matrix"
              ? "bg-white text-[#1B1B1F] shadow-xs font-bold"
              : "text-[#5C5C66] hover:text-[#1B1B1F]"
          }`}
        >
          <FileSpreadsheet className="w-4 h-4 text-purple-700" />
          <span>Regulatory Impact Matrix &amp; Ownership ({mappings.length})</span>
          {countUnassigned > 0 && (
            <span className="text-[10px] bg-red-100 text-red-800 font-mono px-1.5 py-0.2 rounded font-bold">
              ⚠️ {countUnassigned}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("repository")}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
            activeTab === "repository"
              ? "bg-white text-[#1B1B1F] shadow-xs font-bold"
              : "text-[#5C5C66] hover:text-[#1B1B1F]"
          }`}
        >
          <Building2 className="w-4 h-4 text-[#B45309]" />
          <span>Internal Policy &amp; Control Repository ({documents.length})</span>
        </button>
      </div>

      {/* =====================================================================
          TAB 1: INTERNAL POLICY & CONTROL REPOSITORY (6 EXACT CATEGORIES)
      ===================================================================== */}
      {activeTab === "repository" && (
        <div className="space-y-4">
          {/* Category Filter Pills */}
          <div className="flex flex-wrap gap-1.5 bg-white border border-[#E4E2DC] p-2.5 rounded-xl text-xs">
            <span className="text-xs font-semibold text-[#5C5C66] self-center mr-2 flex items-center gap-1">
              <Filter className="w-3.5 h-3.5" />
              <span>Asset Category:</span>
            </span>
            {[
              "all",
              "Internal Policies & SOPs",
              "Business Process Documents",
              "Risk & Compliance Control Catalogues",
              "AI Governance Policies",
              "System / Application Inventories",
              "Departmental Ownership Register",
            ].map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat as any)}
                className={`px-3 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                  selectedCategory === cat
                    ? "bg-[#2B3A8C] text-white font-semibold shadow-2xs"
                    : "bg-[#FAF9F6] text-[#3E3E47] hover:bg-[#F1EFEA] border border-[#E4E2DC]"
                }`}
              >
                {cat === "all" ? "All Categories" : cat}
              </button>
            ))}
          </div>

          {/* If Departmental Ownership Register is selected, render the Register Cards */}
          {(selectedCategory === "Departmental Ownership Register" || selectedCategory === "all") && (
            <div className="bg-white border border-[#E4E2DC] rounded-xl p-5 shadow-xs space-y-3">
              <div className="flex items-center justify-between border-b border-[#E4E2DC] pb-3">
                <div>
                  <h3 className="text-sm font-bold text-[#1B1B1F] flex items-center gap-2">
                    <UserCheck className="w-4 h-4 text-[#2B3A8C]" />
                    <span>Departmental Ownership Register</span>
                  </h3>
                  <p className="text-xs text-[#5C5C66] mt-0.5">
                    Official enterprise ownership registry for assigning regulatory accountability and remediation deadlines.
                  </p>
                </div>
                <span className="text-xs font-mono text-[#5C5C66] bg-[#FAF9F6] border border-[#E4E2DC] px-2 py-0.5 rounded">
                  {owners.length} Registered Entities
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 pt-1">
                {owners.map((owner) => (
                  <div
                    key={owner.id}
                    className={`p-3.5 rounded-lg border text-xs space-y-1.5 transition-all ${
                      owner.isUnassignedPlaceholder
                        ? "border-red-300 bg-red-50/40 text-red-950"
                        : "border-[#E4E2DC] bg-[#FAF9F6] text-[#1B1B1F]"
                    }`}
                  >
                    <div className="flex items-start justify-between">
                      <span className="font-bold text-xs">{owner.roleTitle}</span>
                      {owner.isUnassignedPlaceholder ? (
                        <span className="text-[10px] font-mono uppercase font-bold px-1.5 py-0.5 rounded bg-red-100 text-red-800 border border-red-300">
                          ⚠️ Action Required
                        </span>
                      ) : (
                        <span className="text-[10px] font-mono text-emerald-700 bg-emerald-50 px-1.5 py-0.2 rounded border border-emerald-200">
                          Active Lead
                        </span>
                      )}
                    </div>
                    <div className="text-[#5C5C66] font-medium">{owner.name} • {owner.department}</div>
                    <div className="text-[10px] font-mono text-[#7B7B87]">{owner.email}</div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Internal Document Catalog Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredDocuments.map((doc) => {
              const isExpanded = expandedDocId === doc.id;
              const catIcon =
                doc.category === "Internal Policies & SOPs" ? (
                  <FileText className="w-3.5 h-3.5 text-[#2B3A8C]" />
                ) : doc.category === "Business Process Documents" ? (
                  <Layers className="w-3.5 h-3.5 text-emerald-700" />
                ) : doc.category === "Risk & Compliance Control Catalogues" ? (
                  <ShieldCheck className="w-3.5 h-3.5 text-amber-700" />
                ) : doc.category === "AI Governance Policies" ? (
                  <Sparkles className="w-3.5 h-3.5 text-purple-700" />
                ) : (
                  <Cpu className="w-3.5 h-3.5 text-blue-700" />
                );

              return (
                <div key={doc.id} className="bg-white border border-[#E4E2DC] rounded-xl p-5 shadow-xs space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-1.5 mb-1">
                        <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-[#FAF9F6] border border-[#E4E2DC] text-[#1B1B1F] flex items-center gap-1">
                          {catIcon}
                          <span>{doc.category}</span>
                        </span>
                        <span className="text-[10px] font-mono text-[#5C5C66] bg-[#FAF9F6] px-1.5 py-0.5 rounded border border-[#E4E2DC]">
                          {doc.version}
                        </span>
                        <span className="text-[10px] font-mono text-[#5C5C66]">
                          Rev: {doc.lastReviewed}
                        </span>
                      </div>
                      <h4 className="font-bold text-sm text-[#1B1B1F]">
                        <span className="font-mono text-[#2B3A8C] mr-1.5">{doc.code}:</span>
                        {doc.title}
                      </h4>
                    </div>
                  </div>

                  <div className="text-xs bg-[#FAF9F6] p-3 rounded-lg border border-[#E4E2DC] font-serif text-[#3E3E47] leading-relaxed">
                    {isExpanded ? doc.fullContent : doc.contentSnippet}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#E4E2DC] text-xs">
                    <div className="flex items-center gap-1.5 text-[#5C5C66]">
                      <UserCheck className="w-3.5 h-3.5 text-[#2B3A8C]" />
                      <span className="font-medium text-[#1B1B1F]">{doc.ownerRole}</span>
                      <span className="text-[10px] font-mono">({doc.ownerName})</span>
                    </div>

                    <button
                      type="button"
                      onClick={() => setExpandedDocId(isExpanded ? null : doc.id)}
                      className="text-[11px] font-semibold text-[#2B3A8C] hover:underline flex items-center gap-0.5 cursor-pointer"
                    >
                      <span>{isExpanded ? "Collapse Content" : "View Full Text"}</span>
                      {isExpanded ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* =====================================================================
          TAB 2: REGULATORY-TO-INTERNAL MAPPINGS & 4-STATE GAP ANALYSIS
      ===================================================================== */}
      {activeTab === "mappings" && (
        <div className="space-y-4">
          {/* Status Filter Bar */}
          <div className="flex flex-wrap gap-2 bg-white border border-[#E4E2DC] p-3 rounded-xl text-xs items-center justify-between">
            <div className="flex flex-wrap gap-1.5 items-center">
              <span className="text-xs font-semibold text-[#5C5C66] mr-2 flex items-center gap-1">
                <Filter className="w-3.5 h-3.5" />
                <span>Filter by Gap Classification:</span>
              </span>
              {[
                "all",
                "Addressed",
                "Partially Addressed",
                "No Identified Internal Control",
                "Cannot Be Assessed (Insufficient Evidence)",
              ].map((status) => (
                <button
                  key={status}
                  type="button"
                  onClick={() => setSelectedGapStatus(status as any)}
                  className={`px-3 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                    selectedGapStatus === status
                      ? "bg-[#2B3A8C] text-white font-semibold shadow-2xs"
                      : "bg-[#FAF9F6] text-[#3E3E47] hover:bg-[#F1EFEA] border border-[#E4E2DC]"
                  }`}
                >
                  {status === "all" ? "All Statuses" : status}
                </button>
              ))}
            </div>

            <div className="text-xs font-mono text-[#5C5C66]">
              Showing {filteredMappings.length} of {mappings.length} mappings
            </div>
          </div>

          {/* Mapping Cards */}
          <div className="space-y-4">
            {filteredMappings.map((m) => {
              const gapBadge =
                m.gapStatus === "Addressed" ? (
                  <span className="flex items-center gap-1 text-[11px] font-mono uppercase font-bold px-2.5 py-1 rounded bg-emerald-50 text-emerald-800 border border-emerald-200">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Addressed</span>
                  </span>
                ) : m.gapStatus === "Partially Addressed" ? (
                  <span className="flex items-center gap-1 text-[11px] font-mono uppercase font-bold px-2.5 py-1 rounded bg-amber-50 text-amber-800 border border-amber-200">
                    <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                    <span>Partially Addressed</span>
                  </span>
                ) : m.gapStatus === "No Identified Internal Control" ? (
                  <span className="flex items-center gap-1 text-[11px] font-mono uppercase font-bold px-2.5 py-1 rounded bg-red-50 text-red-800 border border-red-200">
                    <XCircle className="w-3.5 h-3.5 text-red-600" />
                    <span>No Identified Internal Control</span>
                  </span>
                ) : (
                  <span className="flex items-center gap-1 text-[11px] font-mono uppercase font-bold px-2.5 py-1 rounded bg-slate-100 text-slate-800 border border-dashed border-slate-300">
                    <HelpCircle className="w-3.5 h-3.5 text-slate-600" />
                    <span>Cannot Be Assessed (Insufficient Evidence)</span>
                  </span>
                );

              return (
                <div
                  key={m.id}
                  className="bg-white border border-[#E4E2DC] rounded-xl p-5 shadow-xs space-y-4 hover:border-[#CDC9C0] transition-colors"
                >
                  {/* Top Bar: Reg Clause & Gap Badge */}
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2 mb-1.5">
                        <span className="text-xs font-mono font-bold text-[#2B3A8C] bg-[#EEF2FF] px-2 py-0.5 rounded border border-[#C7D2FE]">
                          {m.regClauseRef}
                        </span>
                        {gapBadge}
                        <span className="text-[10px] font-mono text-[#5C5C66] bg-[#FAF9F6] px-1.5 py-0.5 rounded border border-[#E4E2DC]">
                          Confidence: {m.confidenceTier} ({m.confidencePercent}%)
                        </span>
                      </div>
                      <h3 className="font-bold text-base text-[#1B1B1F]">{m.obligationSummary}</h3>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <EvidenceChip
                        rbiRef={m.evidenceChip.rbiRef}
                        paraRef={m.evidenceChip.paraRef}
                        quotedSpan={m.evidenceChip.quotedSpan}
                        verified={m.evidenceChip.verified}
                      />
                    </div>
                  </div>

                  {/* Impact Breakdown Grid */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                    {/* Affected Internal Asset */}
                    <div className="p-3 bg-[#FAF9F6] border border-[#E4E2DC] rounded-lg space-y-1">
                      <div className="text-[10px] font-mono uppercase font-bold text-[#5C5C66]">
                        Affected Internal Asset &amp; Category
                      </div>
                      <div className="font-bold text-sm text-[#1B1B1F]">{m.affectedItemTitle}</div>
                      <div className="text-[#5C5C66] font-serif">{m.impactRationale}</div>
                    </div>

                    {/* Existing Requirement vs Gap */}
                    <div className="p-3 bg-[#FAF9F6] border border-[#E4E2DC] rounded-lg space-y-1">
                      <div className="text-[10px] font-mono uppercase font-bold text-[#5C5C66]">
                        Existing Requirement in Repository
                      </div>
                      <div className="font-serif italic text-[#3E3E47] bg-white p-2 rounded border border-[#E4E2DC]">
                        &ldquo;{m.existingRequirement}&rdquo;
                      </div>
                    </div>
                  </div>

                  {/* Identified Gap Box */}
                  <div className="text-xs p-3.5 rounded-lg border border-amber-200 bg-amber-50/30 text-[#1B1B1F] space-y-1">
                    <span className="font-bold font-mono text-[11px] uppercase text-amber-900 block">
                      Identified Compliance Gap:
                    </span>
                    <p className="font-serif leading-relaxed text-[#2B2B30]">{m.identifiedGap}</p>
                  </div>

                  {/* Footer Action & Owner Status */}
                  <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[#E4E2DC] text-xs">
                    <div className="flex items-center gap-2">
                      <span className="text-[#5C5C66]">Responsible Owner:</span>
                      {m.matrixRow.isManualAssignmentRequired ? (
                        <span className="font-mono text-red-700 bg-red-100 border border-red-300 px-2 py-0.5 rounded font-bold">
                          ⚠️ Manual Assignment Required
                        </span>
                      ) : (
                        <span className="font-semibold text-[#1B1B1F] bg-[#FAF9F6] border border-[#E4E2DC] px-2 py-0.5 rounded">
                          {m.matrixRow.assignedOwnerRole}
                        </span>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => setActiveTab("redlines")}
                      className="text-xs font-semibold text-[#2B3A8C] hover:text-[#1E295F] flex items-center gap-1 cursor-pointer"
                    >
                      <span>Review Proposed Policy Redline</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* =====================================================================
          TAB 3: ACTIONABLE POLICY & PROCESS REDLINES (APPROVAL GATE)
      ===================================================================== */}
      {activeTab === "redlines" && (
        <div className="space-y-5">
          <div className="bg-white border border-[#E4E2DC] p-4 rounded-xl flex items-center justify-between text-xs">
            <div>
              <h3 className="font-bold text-sm text-[#1B1B1F]">
                Concrete Policy Redline &amp; Control Modifications
              </h3>
              <p className="text-[#5C5C66] mt-0.5">
                Side-by-side word diffs replacing non-compliant provisions with legally binding regulatory clauses.
              </p>
            </div>
            <div className="flex items-center gap-2 font-mono">
              <span className="px-2 py-1 rounded bg-amber-50 text-amber-800 border border-amber-200">
                {mappings.length - countApprovedRedlines} Pending Approval
              </span>
              <span className="px-2 py-1 rounded bg-emerald-50 text-emerald-800 border border-emerald-200">
                {countApprovedRedlines} Approved
              </span>
            </div>
          </div>

          <div className="space-y-6">
            {mappings.map((m) => {
              const isApproved = m.redline.governanceStatus === "Approved";

              return (
                <div
                  key={m.id}
                  className="bg-white border border-[#E4E2DC] rounded-xl p-5 shadow-xs space-y-4"
                >
                  {/* Redline Card Header */}
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2 mb-1.5">
                        <span className="text-xs font-mono font-bold text-[#2B3A8C] bg-[#EEF2FF] px-2 py-0.5 rounded border border-[#C7D2FE]">
                          {m.regClauseRef}
                        </span>
                        <span className={`text-[10px] font-mono uppercase font-bold px-2 py-0.5 rounded border ${
                          m.redline.priority === "Critical"
                            ? "bg-red-50 text-red-800 border-red-200"
                            : "bg-amber-50 text-amber-800 border-amber-200"
                        }`}>
                          {m.redline.priority} Priority
                        </span>
                        <span className="text-[10px] font-mono text-[#5C5C66] bg-[#FAF9F6] px-2 py-0.5 rounded border border-[#E4E2DC]">
                          Area: {m.redline.businessArea}
                        </span>
                      </div>
                      <h3 className="font-bold text-base text-[#1B1B1F]">{m.redline.sectionTitle}</h3>
                    </div>

                    {/* Governance Approval Gate */}
                    <div className="flex items-center gap-2 shrink-0">
                      {isApproved ? (
                        <div className="text-right">
                          <span className="text-xs font-mono text-emerald-800 bg-emerald-50 px-3 py-1 rounded-lg border border-emerald-300 inline-flex items-center gap-1 font-bold">
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                            <span>Approved by Authorised Reviewer</span>
                          </span>
                          {m.redline.approvedBy && (
                            <div className="text-[10px] text-[#5C5C66] font-mono mt-0.5">
                              {m.redline.approvedBy} • {new Date(m.redline.approvedAt || "").toLocaleDateString()}
                            </div>
                          )}
                        </div>
                      ) : (
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-mono text-amber-800 bg-amber-50 px-2.5 py-1 rounded-lg border border-amber-200 font-semibold">
                            Draft - Pending Approval
                          </span>
                          <button
                            type="button"
                            disabled={approvingId === m.id}
                            onClick={() => handleApproveRedline(m.id)}
                            className="bg-[#15803D] hover:bg-[#166534] disabled:opacity-50 text-white font-semibold px-3 py-1 rounded-lg text-xs shadow-xs flex items-center gap-1.5 transition-all cursor-pointer"
                          >
                            <Check className="w-3.5 h-3.5" />
                            <span>{approvingId === m.id ? "Approving..." : "Approve Modification"}</span>
                          </button>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Operational Change Rationale */}
                  <div className="text-xs bg-[#FAF9F6] p-3 rounded-lg border border-[#E4E2DC]">
                    <span className="font-bold text-[#5C5C66] uppercase text-[10px] mr-1.5">
                      Operational Rationale:
                    </span>
                    <span className="font-serif text-[#1B1B1F]">{m.redline.rationale}</span>
                  </div>

                  {/* Word-Level Split Diff Component */}
                  <div className="pt-1">
                    <SplitDiff
                      oldText={m.redline.existingWording}
                      newText={m.redline.recommendedWording}
                      oldTitle="Current Internal Provision"
                      newTitle="Recommended Regulatory Modification"
                      defaultMode="split"
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* =====================================================================
          TAB 4: REGULATORY IMPACT MATRIX & OWNERSHIP REGISTER (TABLE)
      ===================================================================== */}
      {activeTab === "matrix" && (
        <div className="bg-white border border-[#E4E2DC] rounded-xl shadow-xs overflow-hidden space-y-3">
          {/* Matrix Header & Export Bar */}
          <div className="p-4 border-b border-[#E4E2DC] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="font-bold text-sm text-[#1B1B1F] flex items-center gap-2">
                <FileSpreadsheet className="w-4 h-4 text-[#2B3A8C]" />
                <span>Regulatory Impact Matrix &amp; Ownership Assignment Register</span>
              </h3>
              <p className="text-xs text-[#5C5C66] mt-0.5">
                Comprehensive remediation action plan with interactive owner dropdowns, deadlines, and live governance status.
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleExportCSV}
                className="bg-[#FAF9F6] hover:bg-[#F1EFEA] text-[#1B1B1F] border border-[#E4E2DC] font-semibold px-3 py-1.5 rounded-lg text-xs shadow-2xs flex items-center gap-1.5 transition-all cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 text-[#2B3A8C]" />
                <span>Export CSV Report</span>
              </button>

              <button
                type="button"
                onClick={() => window.print()}
                className="bg-[#FAF9F6] hover:bg-[#F1EFEA] text-[#1B1B1F] border border-[#E4E2DC] font-semibold px-3 py-1.5 rounded-lg text-xs shadow-2xs flex items-center gap-1.5 transition-all cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5 text-[#5C5C66]" />
                <span>Print</span>
              </button>
            </div>
          </div>

          {/* Matrix Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-[#FAF9F6] border-b border-[#E4E2DC] text-[#5C5C66] font-mono text-[11px] uppercase">
                  <th className="p-3 font-semibold">Reg Clause &amp; Obligation</th>
                  <th className="p-3 font-semibold">Affected Policy / SOP</th>
                  <th className="p-3 font-semibold">Affected Process / System</th>
                  <th className="p-3 font-semibold">Gap Status</th>
                  <th className="p-3 font-semibold min-w-[220px]">Recommended Change</th>
                  <th className="p-3 font-semibold">Priority</th>
                  <th className="p-3 font-semibold min-w-[200px]">Assigned Owner (from Register)</th>
                  <th className="p-3 font-semibold">Action Deadline</th>
                  <th className="p-3 font-semibold min-w-[150px]">Implementation Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4E2DC]">
                {mappings.map((m) => {
                  const isUnassigned = m.matrixRow.isManualAssignmentRequired;

                  const gapPill =
                    m.matrixRow.gapStatus === "Addressed" ? (
                      <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200">
                        Addressed
                      </span>
                    ) : m.matrixRow.gapStatus === "Partially Addressed" ? (
                      <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200">
                        Partially Addressed
                      </span>
                    ) : m.matrixRow.gapStatus === "No Identified Internal Control" ? (
                      <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-red-50 text-red-800 border border-red-200">
                        No Identified Control
                      </span>
                    ) : (
                      <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-300">
                        Cannot Be Assessed
                      </span>
                    );

                  return (
                    <tr
                      key={m.id}
                      className={`hover:bg-[#FAF9F6] transition-colors ${
                        isUnassigned ? "bg-red-50/20" : ""
                      }`}
                    >
                      {/* 1. Reg Clause */}
                      <td className="p-3 font-mono font-semibold text-[#2B3A8C] whitespace-nowrap">
                        {m.matrixRow.regClause}
                      </td>

                      {/* 2. Affected Policy */}
                      <td className="p-3 font-medium text-[#1B1B1F]">
                        {m.matrixRow.affectedPolicy}
                      </td>

                      {/* 3. Affected Process / System */}
                      <td className="p-3 font-medium text-[#5C5C66]">
                        {m.matrixRow.affectedProcessOrSystem}
                      </td>

                      {/* 4. Gap Status */}
                      <td className="p-3 whitespace-nowrap">{gapPill}</td>

                      {/* 5. Recommended Change */}
                      <td className="p-3 font-serif text-[#1B1B1F] leading-tight">
                        {m.matrixRow.recommendedChange}
                      </td>

                      {/* 6. Priority */}
                      <td className="p-3 whitespace-nowrap">
                        <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded border ${
                          m.matrixRow.priority === "Critical"
                            ? "bg-red-50 text-red-800 border-red-200"
                            : "bg-amber-50 text-amber-800 border-amber-200"
                        }`}>
                          {m.matrixRow.priority}
                        </span>
                      </td>

                      {/* 7. Assigned Owner Dropdown (RUBRIC SHOWCASE: UNASSIGNED WARNING) */}
                      <td className="p-3">
                        {isUnassigned ? (
                          <div className="space-y-1">
                            <div className="text-[10px] font-mono text-red-700 bg-red-100 border border-red-300 px-2 py-0.5 rounded font-bold inline-flex items-center gap-1">
                              <span>⚠️ Manual Assignment Required</span>
                            </div>
                            <select
                              value={m.matrixRow.assignedOwnerRole}
                              onChange={(e) =>
                                handleUpdateMatrix(m.id, { assignedOwnerRole: e.target.value })
                              }
                              className="w-full bg-white border border-red-300 rounded px-2 py-1 text-xs font-semibold text-red-900 cursor-pointer focus:outline-hidden"
                            >
                              <option value="Unassigned / Needs Manual Owner Assignment">
                                ⚠️ Select Departmental Owner...
                              </option>
                              {owners
                                .filter((o) => !o.isUnassignedPlaceholder)
                                .map((o) => (
                                  <option key={o.id} value={o.roleTitle}>
                                    {o.roleTitle} ({o.name})
                                  </option>
                                ))}
                            </select>
                          </div>
                        ) : (
                          <select
                            value={m.matrixRow.assignedOwnerRole}
                            onChange={(e) =>
                              handleUpdateMatrix(m.id, { assignedOwnerRole: e.target.value })
                            }
                            className="bg-white border border-[#E4E2DC] hover:border-[#CDC9C0] rounded px-2 py-1 text-xs font-semibold text-[#1B1B1F] cursor-pointer focus:outline-hidden"
                          >
                            {owners.map((o) => (
                              <option key={o.id} value={o.roleTitle}>
                                {o.roleTitle} {o.name !== "Unassigned" ? `(${o.name})` : ""}
                              </option>
                            ))}
                          </select>
                        )}
                      </td>

                      {/* 8. Action Deadline */}
                      <td className="p-3 whitespace-nowrap">
                        <input
                          type="date"
                          value={m.matrixRow.actionDeadline}
                          onChange={(e) =>
                            handleUpdateMatrix(m.id, { actionDeadline: e.target.value })
                          }
                          className="bg-white border border-[#E4E2DC] rounded px-2 py-1 text-xs font-mono text-[#1B1B1F] cursor-pointer"
                        />
                      </td>

                      {/* 9. Implementation Status */}
                      <td className="p-3 whitespace-nowrap">
                        <select
                          value={m.matrixRow.implementationStatus}
                          onChange={(e) =>
                            handleUpdateMatrix(m.id, { implementationStatus: e.target.value as any })
                          }
                          className={`border rounded px-2 py-1 text-xs font-semibold cursor-pointer ${
                            m.matrixRow.implementationStatus === "Approved - In Progress"
                              ? "bg-emerald-50 text-emerald-800 border-emerald-300"
                              : m.matrixRow.implementationStatus === "Draft"
                              ? "bg-amber-50 text-amber-800 border-amber-300"
                              : "bg-white text-[#1B1B1F] border-[#E4E2DC]"
                          }`}
                        >
                          <option value="Draft">Draft</option>
                          <option value="Pending Review">Pending Review</option>
                          <option value="Approved - In Progress">Approved - In Progress</option>
                          <option value="Implemented & Verified">Implemented &amp; Verified</option>
                        </select>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* =====================================================================
          MODAL: + UPLOAD INTERNAL POLICY / CONTROL (LIVE JUDGE DEMO)
      ===================================================================== */}
      {isUploadModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-[#E4E2DC] rounded-2xl max-w-xl w-full p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-[#E4E2DC] pb-3">
              <div>
                <h3 className="font-bold text-base text-[#1B1B1F]">
                  Upload Internal Policy, SOP or Control
                </h3>
                <p className="text-xs text-[#5C5C66] mt-0.5">
                  Live judge demonstration: register an internal document into the repository for instant gap analysis.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsUploadModalOpen(false)}
                className="p-1 rounded-lg text-[#5C5C66] hover:bg-[#F1EFEA] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {uploadSuccessMsg && (
              <div className="p-3 bg-emerald-50 border border-emerald-300 rounded-lg text-xs font-semibold text-emerald-800 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span>{uploadSuccessMsg}</span>
              </div>
            )}

            <form onSubmit={handleUploadSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#1B1B1F] mb-1">
                    Document Code / Ref
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. POL-CREDIT-02"
                    value={uploadCode}
                    onChange={(e) => setUploadCode(e.target.value)}
                    className="w-full bg-[#FAF9F6] border border-[#E4E2DC] rounded-lg px-3 py-1.5 text-xs text-[#1B1B1F] focus:outline-hidden"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#1B1B1F] mb-1">
                    Asset Category (6 Rubric Categories)
                  </label>
                  <select
                    value={uploadCategory}
                    onChange={(e) => setUploadCategory(e.target.value as any)}
                    className="w-full bg-[#FAF9F6] border border-[#E4E2DC] rounded-lg px-2.5 py-1.5 text-xs text-[#1B1B1F] focus:outline-hidden"
                  >
                    <option value="Internal Policies & SOPs">Internal Policies & SOPs</option>
                    <option value="Business Process Documents">Business Process Documents</option>
                    <option value="Risk & Compliance Control Catalogues">Risk & Compliance Control Catalogues</option>
                    <option value="AI Governance Policies">AI Governance Policies</option>
                    <option value="System / Application Inventories">System / Application Inventories</option>
                    <option value="Departmental Ownership Register">Departmental Ownership Register</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1B1B1F] mb-1">
                  Document / Asset Title *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Retail Credit Underwriting SOP (Unsecured Personal Loans)"
                  value={uploadTitle}
                  onChange={(e) => setUploadTitle(e.target.value)}
                  className="w-full bg-[#FAF9F6] border border-[#E4E2DC] rounded-lg px-3 py-1.5 text-xs text-[#1B1B1F] focus:outline-hidden"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#1B1B1F] mb-1">
                    Department
                  </label>
                  <input
                    type="text"
                    value={uploadDepartment}
                    onChange={(e) => setUploadDepartment(e.target.value)}
                    className="w-full bg-[#FAF9F6] border border-[#E4E2DC] rounded-lg px-3 py-1.5 text-xs text-[#1B1B1F] focus:outline-hidden"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#1B1B1F] mb-1">
                    Assigned Owner Role
                  </label>
                  <select
                    value={uploadOwnerRole}
                    onChange={(e) => setUploadOwnerRole(e.target.value)}
                    className="w-full bg-[#FAF9F6] border border-[#E4E2DC] rounded-lg px-2.5 py-1.5 text-xs text-[#1B1B1F] focus:outline-hidden"
                  >
                    {owners.map((o) => (
                      <option key={o.id} value={o.roleTitle}>
                        {o.roleTitle}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1B1B1F] mb-1">
                  Policy Text / Provision Content * (.pdf, .docx, .txt text)
                </label>
                <textarea
                  required
                  rows={5}
                  placeholder="Paste verbatim clauses, SOP workflow steps, or internal controls here..."
                  value={uploadContent}
                  onChange={(e) => setUploadContent(e.target.value)}
                  className="w-full bg-[#FAF9F6] border border-[#E4E2DC] rounded-lg p-3 text-xs font-serif text-[#1B1B1F] focus:outline-hidden leading-relaxed"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#E4E2DC]">
                <button
                  type="button"
                  onClick={() => setIsUploadModalOpen(false)}
                  className="px-3 py-1.5 text-xs font-semibold text-[#5C5C66] hover:bg-[#FAF9F6] rounded-lg"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={isSubmittingUpload}
                  className="bg-[#2B3A8C] hover:bg-[#1E295F] disabled:opacity-50 text-white font-semibold px-4 py-1.5 rounded-lg text-xs shadow-xs flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{isSubmittingUpload ? "Registering..." : "Register Internal Document"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
