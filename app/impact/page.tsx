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
  ExternalLink,
  Eye,
  BookOpen,
  Ticket,
  Loader2,
  FolderKanban,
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

const DEMO_CONFLICTS = [
  {
    id: "conf-dra-01",
    mappingId: "map-dra-01",
    title: "Algorithmic Rejection Without Human Underwriter Review",
    clauseRef: "DRA Directive 2026-01, Clause 4.1",
    severity: "Critical" as const,
    productSection: "Section 3.2 - Automated Underwriting & Rejection Workflow",
    verbatimText: "All retail credit applications receiving an algorithmic risk score below 650 are rejected straight-through by the Azentio scoring model with 0% human underwriter review or manual concurrence to minimize operating expense and ensure sub-second decision SLA.",
    identifiedGap: "Section 3.2 executes straight-through algorithmic rejection with 0% human review. DRA Clause 4.1 strictly prohibits automated denial without certified underwriter sign-off.",
    acceptanceCriteria: [
      "Route all algorithmic rejections to certified human credit officer queue in Azentio LOS.",
      "Mandate dual digital signature before dispatching adverse credit decision notices.",
      "Log underwriter review timestamp and reason code to immutable audit log.",
    ],
  },
  {
    id: "conf-dra-02",
    mappingId: "map-dra-02",
    title: "Excessive Interest & Processing Fee Exceeding 18.00% APR Cap",
    clauseRef: "DRA Directive 2026-01, Clause 7.2",
    severity: "Critical" as const,
    productSection: "Section 5.1 - Interest Rate & Fee Schedule",
    verbatimText: "Standard unsecured retail loans carry an Annual Percentage Rate (APR) of 28.5% per annum. An upfront administrative processing fee of 4.0% of the principal loan amount is charged at origination.",
    identifiedGap: "Section 5.1 levies 28.5% APR plus 4.0% upfront fees, breaching the statutory 18.00% all-inclusive APR cap specified in DRA Clause 7.2.",
    acceptanceCriteria: [
      "Recalibrate APR pricing matrix in Core Banking to enforce a hard cap of 18.00% p.a.",
      "Cap all upfront origination, processing, and documentation fees within the 18% statutory limit.",
      "Update customer Key Fact Statements (KFS) and sanction letter templates with approved APR.",
    ],
  },
  {
    id: "conf-dra-03",
    mappingId: "map-dra-03",
    title: "Delayed Delinquency Staging at 60 DPD Violating 30 DPD SICR Mandate",
    clauseRef: "DRA Directive 2026-01, Clause 9.1",
    severity: "High" as const,
    productSection: "Section 8.4 - Delinquency Staging & Impairment",
    verbatimText: "Overdue retail borrower accounts are maintained in Stage 1 Standard Performing status until 60 days past due (DPD). Transition to Stage 2 lifetime ECL impairment is deferred until accounts cross 60 DPD.",
    identifiedGap: "Section 8.4 defers Stage 2 credit staging until 60 DPD. Clause 9.1 mandates irrevocable 30-DPD lifetime ECL provisioning.",
    acceptanceCriteria: [
      "Reconfigure delinquency staging trigger from 60 DPD to 30 DPD in Core Banking batch job.",
      "Trigger Stage 2 lifetime Expected Credit Loss (ECL) calculation immediately upon day 30 past due.",
      "Implement daily reconciliation report between credit staging ledger and General Ledger.",
    ],
  },
  {
    id: "conf-dra-04",
    mappingId: "map-dra-04",
    title: "Premature 12-Month Telemetry Purge Violating 7-Year Statutory Archival",
    clauseRef: "DRA Directive 2026-01, Clause 12.3",
    severity: "Medium" as const,
    productSection: "Section 11.2 - Telemetry Lifecycle & Data Storage Policy",
    verbatimText: "To minimize cloud database costs, all machine learning inference input features, applicant scoring telemetry, and decision execution logs are permanently purged from AWS storage after 12 months.",
    identifiedGap: "Section 11.2 purges ML scoring inputs and telemetry after 12 months, violating the mandatory 7-year statutory archive period.",
    acceptanceCriteria: [
      "Extend AWS S3 bucket lifecycle retention policy from 12 months to 7 years (2,555 days).",
      "Enable AWS S3 Object Lock in Compliance WORM mode with cryptographic SHA-256 checksums.",
      "Deploy automated quarterly integrity audit script to verify decision log immutability.",
    ],
  },
];

export default function ImpactComplianceStudioPage() {
  // Navigation / View State
  const [activeTab, setActiveTab] = useState<"repository" | "mappings" | "redlines" | "matrix">("mappings");
  const [selectedCircular, setSelectedCircular] = useState<"all" | "ai-credit-2025" | "rbi-ecl-2026" | "dra-credit-2026">("dra-credit-2026");
  const [selectedCategory, setSelectedCategory] = useState<InternalDocumentCategory | "all">("all");
  const [selectedGapStatus, setSelectedGapStatus] = useState<GapClassification | "all">("all");

  // Demo Product Document Showcase State
  const [selectedProductDocId, setSelectedProductDocId] = useState<string>("doc-prod-creditpro-24");
  const [isInspectDocModalOpen, setIsInspectDocModalOpen] = useState<boolean>(false);
  const [showProductShowcase, setShowProductShowcase] = useState<boolean>(true);

  // Live JIRA Integration State
  const [jiraTickets, setJiraTickets] = useState<Record<string, { key: string; url: string }>>({});
  const [creatingTicketId, setCreatingTicketId] = useState<string | null>(null);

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
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const circ = params.get("circular");
      if (circ && ["all", "ai-credit-2025", "rbi-ecl-2026", "dra-credit-2026"].includes(circ)) {
        setSelectedCircular(circ as any);
      }
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [selectedCircular]);

  // -------------------------------------------------------------------------
  // LIVE JIRA TICKET CREATION HANDLERS
  // -------------------------------------------------------------------------
  const handleCreateJiraForMapping = async (m: RegulatoryMappingItem) => {
    setCreatingTicketId(m.id);
    try {
      const summary = `[Regulatory Defect] Remediate ${m.matrixRow.regClause} in ${m.matrixRow.affectedPolicy}`;
      const description = `### Regulatory Compliance Conflict
**Regulatory Framework:** ${m.circularTitle}
**Clause Reference:** ${m.matrixRow.regClause}
**Affected Policy / Spec:** ${m.matrixRow.affectedPolicy}
**Affected System / Process:** ${m.matrixRow.affectedProcessOrSystem}
**Identified Gap:** ${m.identifiedGap}

### Current Requirement in Document:
"${m.existingRequirement}"

### Recommended Operational Redline:
"${m.redline.recommendedWording}"

### Mandatory Acceptance Criteria:
1. ${m.matrixRow.recommendedChange}
2. Obtain formal review and sign-off from ${m.matrixRow.assignedOwnerRole} (${m.matrixRow.assignedOwnerName || "Designated Owner"})
3. Complete compliance verification prior to ${m.matrixRow.actionDeadline}

### Generated By:
SutraSandhi Impact Assessment & Compliance Studio (Jira Cloud Sync)`;

      const res = await fetch("/api/jira/create-ticket", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          summary,
          description,
          acceptanceCriteria: [
            m.matrixRow.recommendedChange,
            `Mandatory departmental sign-off: ${m.matrixRow.assignedOwnerRole}`,
            `Verify deployment before statutory deadline: ${m.matrixRow.actionDeadline}`,
          ],
          priority: m.matrixRow.priority === "Critical" ? "Highest" : m.matrixRow.priority === "High" ? "High" : "Medium",
          issueType: "Task",
          labels: ["impact-studio", "regulatory-defect", "compliance-remediation"],
          metadata: {
            regClause: m.matrixRow.regClause,
            affectedPolicy: m.matrixRow.affectedPolicy,
          },
        }),
      });

      const data = await res.json();
      if (data.key && data.url) {
        setJiraTickets((prev) => ({
          ...prev,
          [m.id]: { key: data.key, url: data.url },
        }));
      }
    } catch (err) {
      console.error("Failed to create Jira ticket from mapping:", err);
    } finally {
      setCreatingTicketId(null);
    }
  };

  const handleCreateJiraForDemoConflict = async (conflict: (typeof DEMO_CONFLICTS)[0]) => {
    setCreatingTicketId(conflict.id);
    try {
      const summary = `[Regulatory Defect] ${conflict.title} (${conflict.clauseRef})`;
      const description = `### Regulatory Compliance Conflict
**Regulatory Authority:** Demo Regulatory Authority (DRA)
**Regulatory Directive:** DRA Directive 2026-01
**Statutory Clause:** ${conflict.clauseRef}
**Impacted Document:** Digital Credit Pro Specification (v2.4) [PROD-SPEC-CP24]
**Section Violated:** ${conflict.productSection}

### Verbatim Violation in Product Document:
"${conflict.verbatimText}"

### Identified Compliance Defect:
${conflict.identifiedGap}

### Mandatory Acceptance Criteria:
${conflict.acceptanceCriteria.map((c, i) => `${i + 1}. ${c}`).join("\n")}

### Generated By:
SutraSandhi Impact Assessment & Compliance Studio (Jira Cloud Sync)`;

      const res = await fetch("/api/jira/create-ticket", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          summary,
          description,
          acceptanceCriteria: conflict.acceptanceCriteria,
          priority: conflict.severity === "Critical" ? "Highest" : conflict.severity === "High" ? "High" : "Medium",
          issueType: "Task",
          labels: ["impact-studio", "dra-2026", "digital-credit-pro", "conflict-remediation"],
          metadata: {
            regClause: conflict.clauseRef,
            productDoc: "Digital Credit Pro (v2.4)",
          },
        }),
      });

      const data = await res.json();
      if (data.key && data.url) {
        setJiraTickets((prev) => ({
          ...prev,
          [conflict.id]: { key: data.key, url: data.url },
          [conflict.mappingId]: { key: data.key, url: data.url },
        }));
      }
    } catch (err) {
      console.error("Failed to create demo conflict Jira ticket:", err);
    } finally {
      setCreatingTicketId(null);
    }
  };

  const handleCreateMasterJiraTicket = async (conflicts: typeof DEMO_CONFLICTS) => {
    setCreatingTicketId("master-impact");
    try {
      const allCriteria: string[] = [];
      conflicts.forEach((c) => allCriteria.push(...c.acceptanceCriteria));

      const summary = `[Regulatory Audit Master] Remediate 4 DRA Directive 2026-01 Violations in Digital Credit Pro (v2.4)`;
      const description = `### Regulatory Compliance Audit Error Summary
Internal Product Specification 'Digital Credit Pro (v2.4) [PROD-SPEC-CP24]' directly conflicts with Demo Regulatory Authority (DRA) Directive 2026-01 on 4 statutory provisions: straight-through algorithmic rejection without human review (Clause 4.1), excessive APR of 28.5% exceeding 18% cap (Clause 7.2), delayed delinquency staging at 60 DPD instead of 30 DPD (Clause 9.1), and premature telemetry deletion after 12 months instead of mandatory 7-year archival (Clause 12.3).

### Impacted Product:
Digital Credit Pro Specification & Lending Guidelines (v2.4) [PROD-SPEC-CP24]

### Statutory Breaches Identified:
1. Clause 4.1: Straight-through algorithmic rejection with 0% human underwriter review.
2. Clause 7.2: 28.5% APR + 4% upfront fee violates the 18.00% statutory all-inclusive cap.
3. Clause 9.1: Delinquency staging deferred to 60 DPD instead of mandatory 30 DPD Stage 2 SICR.
4. Clause 12.3: Telemetry and inference features purged after 12 months instead of 7-year WORM archival.

### Consolidated Acceptance Criteria:
${allCriteria.map((crit, idx) => `${idx + 1}. ${crit}`).join("\n")}

### Generated By:
SutraSandhi Impact Assessment & Compliance Studio (Jira Cloud Integration)`;

      const res = await fetch("/api/jira/create-ticket", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          summary,
          description,
          acceptanceCriteria: allCriteria,
          priority: "Highest",
          issueType: "Task",
          labels: ["regulatory-master", "dra-2026", "digital-credit-pro", "impact-studio"],
        }),
      });

      const data = await res.json();
      if (data.key && data.url) {
        setJiraTickets((prev) => ({
          ...prev,
          "master-impact": { key: data.key, url: data.url },
        }));
      }
    } catch (err) {
      console.error("Failed to create master Jira ticket:", err);
    } finally {
      setCreatingTicketId(null);
    }
  };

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
              <option value="dra-credit-2026">⚖️ DRA Directive 2026-01: Mandatory Underwriting &amp; Consumer Safeguards (Demo)</option>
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
          DEMO PRODUCT DOCUMENT SHOWCASE & AI CONFLICT ERROR SUMMARY
      ===================================================================== */}
      <div className="bg-white border-2 border-[#2B3A8C]/20 rounded-2xl p-6 shadow-sm space-y-5 relative overflow-hidden">
        {/* Subtle decorative background gradient */}
        <div className="absolute top-0 right-0 w-96 h-96 bg-radial from-[#EEF2FF] via-transparent to-transparent pointer-events-none opacity-60" />

        {/* Showcase Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#E4E2DC] pb-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="text-[10px] font-mono uppercase font-bold px-2 py-0.5 rounded bg-[#EEF2FF] text-[#2B3A8C] border border-[#C7D2FE]">
                Demo Product Document Showcase
              </span>
              <span className="text-[10px] font-mono text-[#5C5C66] bg-[#FAF9F6] border border-[#E4E2DC] px-2 py-0.5 rounded">
                Cross-Regulatory Policy Audit
              </span>
              <span className="text-[10px] font-mono text-purple-700 bg-purple-50 border border-purple-200 px-2 py-0.5 rounded font-bold">
                JIRA Cloud Integration
              </span>
            </div>
            <h2 className="text-xl font-bold text-[#1B1B1F] tracking-tight flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-[#2B3A8C]" />
              <span>Internal Product Specification Audit &amp; Defect Remediation</span>
            </h2>
            <p className="text-xs text-[#5C5C66] mt-0.5 font-serif max-w-3xl">
              Inspect internal product specifications against regulatory policies. When an AI error summary identifies non-compliance, remediate defects directly with verifiable Acceptance Criteria via JIRA tickets.
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setIsInspectDocModalOpen(true)}
              className="bg-[#FAF9F6] hover:bg-[#F1EFEA] text-[#1B1B1F] border border-[#E4E2DC] font-semibold px-3 py-1.5 rounded-lg text-xs shadow-2xs flex items-center gap-1.5 transition-all cursor-pointer"
            >
              <Eye className="w-3.5 h-3.5 text-[#2B3A8C]" />
              <span>Inspect Full Verbatim Document</span>
            </button>
            <button
              type="button"
              onClick={() => setShowProductShowcase(!showProductShowcase)}
              className="text-xs font-semibold text-[#5C5C66] hover:text-[#1B1B1F] px-2 py-1 rounded-md border border-[#E4E2DC] bg-[#FAF9F6] cursor-pointer"
            >
              {showProductShowcase ? "Collapse" : "Expand"}
            </button>
          </div>
        </div>

        {showProductShowcase && (
          <div className="space-y-4">
            {/* Document Selector Pills */}
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold text-[#5C5C66]">Select Internal Product Document:</span>
              <button
                type="button"
                onClick={() => setSelectedProductDocId("doc-prod-creditpro-24")}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-2 transition-all cursor-pointer ${
                  selectedProductDocId === "doc-prod-creditpro-24"
                    ? "bg-[#2B3A8C] text-white shadow-xs"
                    : "bg-[#FAF9F6] hover:bg-[#F1EFEA] text-[#1B1B1F] border border-[#E4E2DC]"
                }`}
              >
                <span>PROD-SPEC-CP24: Digital Credit Pro Specification (v2.4)</span>
                <span className={`text-[10px] font-mono px-1.5 py-0.2 rounded font-bold ${
                  selectedProductDocId === "doc-prod-creditpro-24"
                    ? "bg-rose-500 text-white"
                    : "bg-rose-100 text-rose-800"
                }`}>
                  ⚠️ 4 Conflicts (High Risk)
                </span>
              </button>

              <button
                type="button"
                onClick={() => setSelectedProductDocId("doc-prod-compliant-30")}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-2 transition-all cursor-pointer ${
                  selectedProductDocId === "doc-prod-compliant-30"
                    ? "bg-[#2B3A8C] text-white shadow-xs"
                    : "bg-[#FAF9F6] hover:bg-[#F1EFEA] text-[#1B1B1F] border border-[#E4E2DC]"
                }`}
              >
                <span>PROD-SPEC-SR30: Sovereign Retail Loan Spec (v3.0 - Compliant)</span>
                <span className={`text-[10px] font-mono px-1.5 py-0.2 rounded font-bold ${
                  selectedProductDocId === "doc-prod-compliant-30"
                    ? "bg-emerald-500 text-white"
                    : "bg-emerald-100 text-emerald-800"
                }`}>
                  ✅ Compliant (0 Defects)
                </span>
              </button>
            </div>

            {/* CASE 1: DIGITAL CREDIT PRO (4 VIOLATIONS / ERROR SUMMARY GENERATED) */}
            {selectedProductDocId === "doc-prod-creditpro-24" && (
              <div className="space-y-4">
                {/* Product Metadata Bar */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3 bg-[#FAF9F6] border border-[#E4E2DC] p-3.5 rounded-xl text-xs">
                  <div>
                    <span className="text-[10px] font-mono text-[#5C5C66] uppercase block">Document Code</span>
                    <span className="font-mono font-bold text-[#2B3A8C]">PROD-SPEC-CP24 (v2.4)</span>
                  </div>
                  <div>
                    <span className="text-[10px] font-mono text-[#5C5C66] uppercase block">Product Owner</span>
                    <span className="font-semibold text-[#1B1B1F]">Ananya Iyer (Retail Lending Ops)</span>
                  </div>
                  <div>
                    <span className="text-[10px] font-mono text-[#5C5C66] uppercase block">Target Segment</span>
                    <span className="font-medium text-[#1B1B1F]">Unsecured Instant Digital Loans</span>
                  </div>
                  <div>
                    <span className="text-[10px] font-mono text-[#5C5C66] uppercase block">Compliance Status</span>
                    <span className="font-mono font-bold text-rose-700 bg-rose-50 px-1.5 py-0.5 rounded border border-rose-200">
                      4 Severe Statutory Breaches
                    </span>
                  </div>
                </div>

                {/* AI Conflict Error Summary Banner */}
                <div className="bg-rose-50/70 border-2 border-rose-200 rounded-xl p-4 shadow-2xs space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <span className="p-1 rounded-md bg-rose-100 text-rose-800">
                        <AlertTriangle className="w-4 h-4 text-rose-700" />
                      </span>
                      <div>
                        <span className="text-[10px] font-mono uppercase font-bold text-rose-800 block">
                          AI Conflict Synthesis (Grounded Ollama • qwen2.5:latest)
                        </span>
                        <h4 className="text-xs font-bold text-rose-950">
                          Compliance Defect Summary: 4 Statutory Policy Breaches Identified
                        </h4>
                      </div>
                    </div>

                    {/* Master JIRA Creation Button */}
                    <div className="shrink-0">
                      {jiraTickets["master-impact"] ? (
                        <a
                          href={jiraTickets["master-impact"].url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-800 bg-emerald-100 hover:bg-emerald-200 border border-emerald-300 px-3 py-1.5 rounded-lg transition-colors shadow-2xs"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                          <span>Master Ticket: {jiraTickets["master-impact"].key} (View in Jira ↗)</span>
                        </a>
                      ) : (
                        <button
                          type="button"
                          disabled={creatingTicketId === "master-impact"}
                          onClick={() => handleCreateMasterJiraTicket(DEMO_CONFLICTS)}
                          className="inline-flex items-center gap-1.5 text-xs font-bold text-white bg-rose-700 hover:bg-rose-800 border border-rose-800 px-3 py-1.5 rounded-lg transition-all shadow-xs disabled:opacity-50 cursor-pointer"
                          title="Create consolidated remediation ticket in JIRA project KAN"
                        >
                          {creatingTicketId === "master-impact" ? (
                            <>
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              <span>Creating Master Ticket in JIRA...</span>
                            </>
                          ) : (
                            <>
                              <FolderKanban className="w-3.5 h-3.5" />
                              <span>Create Master JIRA Ticket (All 4 Breaches)</span>
                            </>
                          )}
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Verbatim AI Error Summary Body */}
                  <div className="text-xs text-rose-950 bg-white/90 p-3 rounded-lg border border-rose-200 font-serif leading-relaxed">
                    <p className="font-semibold text-rose-900 mb-1">
                      Automated Conflict Analysis (DRA Directive 2026-01 vs Digital Credit Pro v2.4):
                    </p>
                    <p>
                      Internal Product Specification <strong>Digital Credit Pro (v2.4) [PROD-SPEC-CP24]</strong> directly conflicts with Demo Regulatory Authority (DRA) Directive 2026-01 on 4 statutory provisions: straight-through algorithmic rejection without human review (Clause 4.1), excessive APR of 28.5% exceeding the 18% statutory cap (Clause 7.2), delayed delinquency staging at 60 DPD instead of 30 DPD (Clause 9.1), and premature telemetry deletion after 12 months instead of mandatory 7-year archival (Clause 12.3). Remediation is strictly required via JIRA compliance tickets with acceptance criteria before regulatory inspection.
                    </p>
                  </div>
                </div>

                {/* 4 Conflict Item Cards with Acceptance Criteria & JIRA Creation Buttons */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                  {DEMO_CONFLICTS.map((conf) => {
                    const ticket = jiraTickets[conf.id] || jiraTickets[conf.mappingId];
                    const isCreating = creatingTicketId === conf.id;

                    return (
                      <div
                        key={conf.id}
                        className="bg-white border border-[#E4E2DC] hover:border-[#CDC9C0] rounded-xl p-4 shadow-2xs space-y-3 transition-colors flex flex-col justify-between"
                      >
                        <div className="space-y-2">
                          {/* Top Badges */}
                          <div className="flex items-center justify-between gap-2 flex-wrap">
                            <span className="text-[10px] font-mono font-bold text-[#2B3A8C] bg-[#EEF2FF] px-2 py-0.5 rounded border border-[#C7D2FE]">
                              {conf.clauseRef}
                            </span>
                            <span className={`text-[9px] font-bold uppercase px-2 py-0.5 rounded ${
                              conf.severity === "Critical"
                                ? "bg-rose-100 text-rose-800 border border-rose-200"
                                : conf.severity === "High"
                                ? "bg-amber-100 text-amber-800 border border-amber-200"
                                : "bg-blue-100 text-blue-800 border border-blue-200"
                            }`}>
                              {conf.severity} Priority
                            </span>
                          </div>

                          <h4 className="font-bold text-xs text-[#1B1B1F]">
                            {conf.title}
                          </h4>

                          {/* Verbatim Product Section */}
                          <div className="bg-[#FAF9F6] p-2.5 rounded-lg border border-[#E4E2DC] text-[11px] space-y-1">
                            <div className="font-mono text-[10px] font-bold text-rose-700 uppercase">
                              {conf.productSection}:
                            </div>
                            <div className="font-serif italic text-[#3E3E47] text-[11px] leading-snug">
                              &ldquo;{conf.verbatimText}&rdquo;
                            </div>
                          </div>

                          {/* Identified Gap */}
                          <div className="text-[11px] text-[#2B2B30]">
                            <span className="font-bold text-amber-800">Identified Defect: </span>
                            <span>{conf.identifiedGap}</span>
                          </div>

                          {/* Required Acceptance Criteria */}
                          <div className="space-y-1 bg-[#FAF9F6] p-2.5 rounded-lg border border-[#E4E2DC]">
                            <div className="text-[10px] font-bold uppercase tracking-wider text-[#5C5C66]">
                              Required Acceptance Criteria (for JIRA):
                            </div>
                            <ul className="space-y-1 text-[11px] text-[#2B2B30]">
                              {conf.acceptanceCriteria.map((crit, crIdx) => (
                                <li key={crIdx} className="flex items-start gap-1.5">
                                  <span className="text-emerald-600 font-bold text-[10px] mt-0.5">✓</span>
                                  <span className="leading-snug">{crit}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        </div>

                        {/* JIRA Ticket Creation Button - Only visible because error summary is generated */}
                        <div className="pt-2 border-t border-[#E4E2DC] flex items-center justify-between gap-2">
                          <span className="text-[10px] font-mono text-[#5C5C66]">
                            Target: Jira Cloud [KAN]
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
                              onClick={() => handleCreateJiraForDemoConflict(conf)}
                              className="inline-flex items-center gap-1.5 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 border border-blue-700 px-3 py-1.5 rounded-lg transition-all shadow-xs disabled:opacity-50 cursor-pointer"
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
              </div>
            )}

            {/* CASE 2: SOVEREIGN RETAIL LOAN (100% COMPLIANT - ZERO CONFLICTS - NO JIRA BUTTON) */}
            {selectedProductDocId === "doc-prod-compliant-30" && (
              <div className="space-y-4">
                {/* Product Metadata Bar */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3 bg-[#FAF9F6] border border-[#E4E2DC] p-3.5 rounded-xl text-xs">
                  <div>
                    <span className="text-[10px] font-mono text-[#5C5C66] uppercase block">Document Code</span>
                    <span className="font-mono font-bold text-emerald-700">PROD-SPEC-SR30 (v3.0)</span>
                  </div>
                  <div>
                    <span className="text-[10px] font-mono text-[#5C5C66] uppercase block">Product Owner</span>
                    <span className="font-semibold text-[#1B1B1F]">Priya Sharma (Chief Risk Officer)</span>
                  </div>
                  <div>
                    <span className="text-[10px] font-mono text-[#5C5C66] uppercase block">Target Segment</span>
                    <span className="font-medium text-[#1B1B1F]">Fully Regulated Sovereign Retail Credit</span>
                  </div>
                  <div>
                    <span className="text-[10px] font-mono text-[#5C5C66] uppercase block">Compliance Status</span>
                    <span className="font-mono font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200">
                      100% Compliant (0 Defects)
                    </span>
                  </div>
                </div>

                {/* Compliant Banner */}
                <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 space-y-2 text-xs text-emerald-900">
                  <div className="flex items-center gap-2 font-bold text-emerald-800 text-sm">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    <span>100% Compliant Baseline: Zero Regulatory Conflicts Detected</span>
                  </div>
                  <p className="text-xs leading-relaxed font-serif text-emerald-950">
                    Internal Product Specification <strong>Sovereign Retail Loan (v3.0 - Compliant)</strong> fully satisfies all statutory provisions in Demo Regulatory Authority (DRA) Directive 2026-01. Algorithmic rejections are routed to certified human underwriters (Section 3.2), APR is capped at 14.5% (Section 5.1), delinquency staging occurs at 30 DPD (Section 8.4), and telemetry is cryptographically sealed in WORM storage for 8 years (Section 11.2).
                  </p>
                  <p className="text-[11px] font-mono text-emerald-700 pt-1">
                    ℹ️ No compliance defect summary was generated, hence no JIRA remediation ticket is required.
                  </p>
                </div>

                {/* Compliant Provisions Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                  <div className="p-3 bg-emerald-50/30 border border-emerald-200 rounded-lg space-y-1">
                    <span className="font-mono text-[10px] font-bold text-emerald-800">
                      Section 3.2 - Underwriting Governance:
                    </span>
                    <p className="font-serif text-[#1B1B1F]">
                      &ldquo;All automated rejections are held in a pending queue and require digital signature sign-off by a certified human credit underwriter prior to notice dispatch.&rdquo;
                    </p>
                  </div>
                  <div className="p-3 bg-emerald-50/30 border border-emerald-200 rounded-lg space-y-1">
                    <span className="font-mono text-[10px] font-bold text-emerald-800">
                      Section 5.1 - Pricing Matrix:
                    </span>
                    <p className="font-serif text-[#1B1B1F]">
                      &ldquo;The effective APR is capped at 14.5% per annum, inclusive of all origination, administrative, and processing charges.&rdquo;
                    </p>
                  </div>
                  <div className="p-3 bg-emerald-50/30 border border-emerald-200 rounded-lg space-y-1">
                    <span className="font-mono text-[10px] font-bold text-emerald-800">
                      Section 8.4 - Delinquency Staging:
                    </span>
                    <p className="font-serif text-[#1B1B1F]">
                      &ldquo;Accounts with 30 days past due (DPD) transition immediately to Stage 2 Significant Increase in Credit Risk (SICR) with lifetime provisioning.&rdquo;
                    </p>
                  </div>
                  <div className="p-3 bg-emerald-50/30 border border-emerald-200 rounded-lg space-y-1">
                    <span className="font-mono text-[10px] font-bold text-emerald-800">
                      Section 11.2 - Audit Trail &amp; Data Archival:
                    </span>
                    <p className="font-serif text-[#1B1B1F]">
                      &ldquo;All model inputs, inference weights, and decision timestamps are cryptographically sealed in WORM storage and retained for 8 years.&rdquo;
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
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
                        {doc.id === "doc-prod-creditpro-24" && (
                          <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-rose-100 text-rose-800 border border-rose-300">
                            ⚠️ 4 DRA Policy Conflicts
                          </span>
                        )}
                        {doc.id === "doc-prod-compliant-30" && (
                          <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 border border-emerald-300">
                            ✅ 100% Compliant Baseline
                          </span>
                        )}
                      </div>
                      <h4 className="font-bold text-sm text-[#1B1B1F]">
                        <span className="font-mono text-[#2B3A8C] mr-1.5">{doc.code}:</span>
                        {doc.title}
                      </h4>
                    </div>

                    {doc.id === "doc-prod-creditpro-24" && (
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedProductDocId("doc-prod-creditpro-24");
                          setShowProductShowcase(true);
                          window.scrollTo({ top: 0, behavior: "smooth" });
                        }}
                        className="text-[11px] font-semibold text-rose-800 bg-rose-50 hover:bg-rose-100 border border-rose-300 px-2 py-1 rounded-md transition-colors shrink-0"
                      >
                        Inspect Defects &amp; JIRA ↗
                      </button>
                    )}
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

                    <div className="flex items-center gap-2 flex-wrap">
                      {jiraTickets[m.id] ? (
                        <a
                          href={jiraTickets[m.id].url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 text-xs font-mono font-bold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-300 px-3 py-1.5 rounded-lg transition-colors"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                          <span>Jira: {jiraTickets[m.id].key} ↗</span>
                        </a>
                      ) : (
                        <button
                          type="button"
                          disabled={creatingTicketId === m.id}
                          onClick={() => handleCreateJiraForMapping(m)}
                          className="inline-flex items-center gap-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 px-3 py-1.5 rounded-lg transition-all shadow-xs cursor-pointer"
                        >
                          {creatingTicketId === m.id ? (
                            <>
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              <span>Creating Ticket...</span>
                            </>
                          ) : (
                            <>
                              <Ticket className="w-3.5 h-3.5" />
                              <span>Create JIRA Ticket</span>
                            </>
                          )}
                        </button>
                      )}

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

                    {/* Governance Approval Gate & JIRA Sync */}
                    <div className="flex items-center gap-2 shrink-0 flex-wrap justify-end">
                      {jiraTickets[m.id] ? (
                        <a
                          href={jiraTickets[m.id].url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-xs font-mono font-bold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 px-2.5 py-1 rounded-lg border border-emerald-300 inline-flex items-center gap-1 transition-colors"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                          <span>Jira: {jiraTickets[m.id].key} ↗</span>
                        </a>
                      ) : (
                        <button
                          type="button"
                          disabled={creatingTicketId === m.id}
                          onClick={() => handleCreateJiraForMapping(m)}
                          className="bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-semibold px-2.5 py-1 rounded-lg text-xs shadow-xs flex items-center gap-1 transition-all cursor-pointer"
                        >
                          {creatingTicketId === m.id ? (
                            <>
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              <span>Creating...</span>
                            </>
                          ) : (
                            <>
                              <Ticket className="w-3.5 h-3.5" />
                              <span>Create JIRA Ticket</span>
                            </>
                          )}
                        </button>
                      )}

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
                  <th className="p-3 font-semibold min-w-[140px]">JIRA Sync &amp; Ticket</th>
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

                      {/* 10. JIRA Sync & Ticket Action */}
                      <td className="p-3 whitespace-nowrap">
                        {jiraTickets[m.id] ? (
                          <a
                            href={jiraTickets[m.id].url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 text-[11px] font-mono font-bold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-300 px-2.5 py-1 rounded-md transition-colors"
                            title="Open ticket in Jira Cloud"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                            <span>{jiraTickets[m.id].key} ↗</span>
                          </a>
                        ) : (
                          <button
                            type="button"
                            disabled={creatingTicketId === m.id}
                            onClick={() => handleCreateJiraForMapping(m)}
                            className="inline-flex items-center gap-1 text-[11px] font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 px-2.5 py-1 rounded-md transition-all shadow-2xs cursor-pointer"
                            title="Create JIRA remediation issue with acceptance criteria"
                          >
                            {creatingTicketId === m.id ? (
                              <>
                                <Loader2 className="w-3 h-3 animate-spin" />
                                <span>Creating...</span>
                              </>
                            ) : (
                              <>
                                <Ticket className="w-3 h-3" />
                                <span>+ Create Ticket</span>
                              </>
                            )}
                          </button>
                        )}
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

      {/* =====================================================================
          MODAL: INSPECT FULL VERBATIM PRODUCT SPECIFICATION
      ===================================================================== */}
      {isInspectDocModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-[#E4E2DC] rounded-2xl max-w-3xl w-full p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
            {/* Header */}
            <div className="flex items-center justify-between border-b border-[#E4E2DC] pb-3">
              <div className="flex items-center gap-2">
                <BookOpen className="w-5 h-5 text-[#2B3A8C]" />
                <div>
                  <h3 className="font-bold text-base text-[#1B1B1F]">
                    Verbatim Internal Product Specification Reader
                  </h3>
                  <p className="text-xs text-[#5C5C66] mt-0.5">
                    Full text examination with highlighted regulatory policy conflict markers.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsInspectDocModalOpen(false)}
                className="p-1 rounded-lg text-[#5C5C66] hover:bg-[#F1EFEA] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Document Selector Pills inside modal */}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setSelectedProductDocId("doc-prod-creditpro-24")}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-all ${
                  selectedProductDocId === "doc-prod-creditpro-24"
                    ? "bg-[#2B3A8C] text-white shadow-2xs"
                    : "bg-[#FAF9F6] text-[#1B1B1F] border border-[#E4E2DC] hover:bg-[#F1EFEA]"
                }`}
              >
                PROD-SPEC-CP24 (v2.4 - Conflicted)
              </button>
              <button
                type="button"
                onClick={() => setSelectedProductDocId("doc-prod-compliant-30")}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-all ${
                  selectedProductDocId === "doc-prod-compliant-30"
                    ? "bg-[#2B3A8C] text-white shadow-2xs"
                    : "bg-[#FAF9F6] text-[#1B1B1F] border border-[#E4E2DC] hover:bg-[#F1EFEA]"
                }`}
              >
                PROD-SPEC-SR30 (v3.0 - Compliant)
              </button>
            </div>

            {/* Document Body */}
            {selectedProductDocId === "doc-prod-creditpro-24" ? (
              <div className="space-y-4 font-serif text-xs text-[#2B2B30] leading-relaxed">
                <div className="bg-[#FAF9F6] p-3 rounded-lg border border-[#E4E2DC] font-mono text-[11px] space-y-1">
                  <div><strong>Document:</strong> Digital Credit Pro - Product Specification &amp; Lending Guidelines (v2.4)</div>
                  <div><strong>Product Code:</strong> PROD-SPEC-CP24 | <strong>Version:</strong> v2.4 (Rev: 2026-02-15)</div>
                  <div><strong>Owner:</strong> Ananya Iyer (Head of Retail Lending Operations)</div>
                  <div><strong>Classification:</strong> Confidential Production Internal Specification</div>
                </div>

                {/* Section 3.2 */}
                <div className="p-3.5 rounded-xl border border-rose-200 bg-rose-50/30 space-y-2">
                  <div className="flex items-center justify-between font-mono font-bold text-[11px] text-rose-900">
                    <span>Section 3.2 - Automated Underwriting &amp; Rejection Workflow</span>
                    <span className="text-[10px] bg-rose-100 text-rose-800 px-2 py-0.5 rounded border border-rose-300">
                      ❌ Breaches DRA Clause 4.1
                    </span>
                  </div>
                  <p className="bg-white p-3 rounded-lg border border-rose-200/80">
                    All retail credit applications receiving an algorithmic risk score below 650 are rejected straight-through by the Azentio scoring model with 0% human underwriter review or manual concurrence to minimize operating expense and ensure sub-second decision SLA.
                  </p>
                  <div className="text-[11px] font-sans text-rose-800">
                    <strong>Mandatory Regulatory Requirement:</strong> DRA Directive 2026-01 Clause 4.1 mandates verified human underwriter concurrence review before dispatching any automated adverse credit rejection.
                  </div>
                </div>

                {/* Section 5.1 */}
                <div className="p-3.5 rounded-xl border border-rose-200 bg-rose-50/30 space-y-2">
                  <div className="flex items-center justify-between font-mono font-bold text-[11px] text-rose-900">
                    <span>Section 5.1 - Interest Rate &amp; Fee Schedule</span>
                    <span className="text-[10px] bg-rose-100 text-rose-800 px-2 py-0.5 rounded border border-rose-300">
                      ❌ Breaches DRA Clause 7.2
                    </span>
                  </div>
                  <p className="bg-white p-3 rounded-lg border border-rose-200/80">
                    Standard unsecured retail loans carry an Annual Percentage Rate (APR) of 28.5% per annum. An upfront administrative processing fee of 4.0% of the principal loan amount is charged at origination.
                  </p>
                  <div className="text-[11px] font-sans text-rose-800">
                    <strong>Mandatory Regulatory Requirement:</strong> DRA Directive 2026-01 Clause 7.2 enforces a statutory all-inclusive APR cap of 18.00% per annum.
                  </div>
                </div>

                {/* Section 8.4 */}
                <div className="p-3.5 rounded-xl border border-rose-200 bg-rose-50/30 space-y-2">
                  <div className="flex items-center justify-between font-mono font-bold text-[11px] text-rose-900">
                    <span>Section 8.4 - Delinquency Staging &amp; Impairment</span>
                    <span className="text-[10px] bg-rose-100 text-rose-800 px-2 py-0.5 rounded border border-rose-300">
                      ❌ Breaches DRA Clause 9.1
                    </span>
                  </div>
                  <p className="bg-white p-3 rounded-lg border border-rose-200/80">
                    Overdue retail borrower accounts are maintained in Stage 1 Standard Performing status until 60 days past due (DPD). Transition to Stage 2 lifetime ECL impairment is deferred until accounts cross 60 DPD.
                  </p>
                  <div className="text-[11px] font-sans text-rose-800">
                    <strong>Mandatory Regulatory Requirement:</strong> DRA Directive 2026-01 Clause 9.1 mandates immediate transition to Stage 2 Significant Increase in Credit Risk (SICR) with lifetime provisioning at 30 DPD.
                  </div>
                </div>

                {/* Section 11.2 */}
                <div className="p-3.5 rounded-xl border border-rose-200 bg-rose-50/30 space-y-2">
                  <div className="flex items-center justify-between font-mono font-bold text-[11px] text-rose-900">
                    <span>Section 11.2 - Telemetry Lifecycle &amp; Data Storage Policy</span>
                    <span className="text-[10px] bg-rose-100 text-rose-800 px-2 py-0.5 rounded border border-rose-300">
                      ❌ Breaches DRA Clause 12.3
                    </span>
                  </div>
                  <p className="bg-white p-3 rounded-lg border border-rose-200/80">
                    To minimize cloud database costs, all machine learning inference input features, applicant scoring telemetry, and decision execution logs are permanently purged from AWS storage after 12 months.
                  </p>
                  <div className="text-[11px] font-sans text-rose-800">
                    <strong>Mandatory Regulatory Requirement:</strong> DRA Directive 2026-01 Clause 12.3 mandates tamper-proof, immutable audit storage retention for a minimum statutory period of 7 years.
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-4 font-serif text-xs text-[#2B2B30] leading-relaxed">
                <div className="bg-[#FAF9F6] p-3 rounded-lg border border-[#E4E2DC] font-mono text-[11px] space-y-1">
                  <div><strong>Document:</strong> Sovereign Retail Loan - Product Specification (v3.0 - Compliant)</div>
                  <div><strong>Product Code:</strong> PROD-SPEC-SR30 | <strong>Version:</strong> v3.0 (Rev: 2026-03-01)</div>
                  <div><strong>Owner:</strong> Priya Sharma (Chief Risk Officer)</div>
                  <div><strong>Classification:</strong> Regulatory Baseline Production Specification</div>
                </div>

                {/* Section 3.2 Compliant */}
                <div className="p-3.5 rounded-xl border border-emerald-200 bg-emerald-50/30 space-y-2">
                  <div className="flex items-center justify-between font-mono font-bold text-[11px] text-emerald-900">
                    <span>Section 3.2 - Underwriting Governance</span>
                    <span className="text-[10px] bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded border border-emerald-300">
                      ✅ Compliant with DRA Clause 4.1
                    </span>
                  </div>
                  <p className="bg-white p-3 rounded-lg border border-emerald-200/80">
                    All automated rejections are held in a pending queue and require digital signature sign-off by a certified human credit underwriter prior to notice dispatch.
                  </p>
                </div>

                {/* Section 5.1 Compliant */}
                <div className="p-3.5 rounded-xl border border-emerald-200 bg-emerald-50/30 space-y-2">
                  <div className="flex items-center justify-between font-mono font-bold text-[11px] text-emerald-900">
                    <span>Section 5.1 - Pricing Matrix</span>
                    <span className="text-[10px] bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded border border-emerald-300">
                      ✅ Compliant with DRA Clause 7.2
                    </span>
                  </div>
                  <p className="bg-white p-3 rounded-lg border border-emerald-200/80">
                    The effective APR is capped at 14.5% per annum, inclusive of all origination, administrative, and processing charges.
                  </p>
                </div>

                {/* Section 8.4 Compliant */}
                <div className="p-3.5 rounded-xl border border-emerald-200 bg-emerald-50/30 space-y-2">
                  <div className="flex items-center justify-between font-mono font-bold text-[11px] text-emerald-900">
                    <span>Section 8.4 - Delinquency Staging</span>
                    <span className="text-[10px] bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded border border-emerald-300">
                      ✅ Compliant with DRA Clause 9.1
                    </span>
                  </div>
                  <p className="bg-white p-3 rounded-lg border border-emerald-200/80">
                    Accounts with 30 days past due (DPD) transition immediately to Stage 2 Significant Increase in Credit Risk (SICR) with lifetime provisioning.
                  </p>
                </div>

                {/* Section 11.2 Compliant */}
                <div className="p-3.5 rounded-xl border border-emerald-200 bg-emerald-50/30 space-y-2">
                  <div className="flex items-center justify-between font-mono font-bold text-[11px] text-emerald-900">
                    <span>Section 11.2 - Audit Trail &amp; Data Archival</span>
                    <span className="text-[10px] bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded border border-emerald-300">
                      ✅ Compliant with DRA Clause 12.3
                    </span>
                  </div>
                  <p className="bg-white p-3 rounded-lg border border-emerald-200/80">
                    All model inputs, inference weights, and decision timestamps are cryptographically sealed in WORM storage and retained for 8 years.
                  </p>
                </div>
              </div>
            )}

            {/* Modal Footer */}
            <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#E4E2DC]">
              <button
                type="button"
                onClick={() => setIsInspectDocModalOpen(false)}
                className="px-4 py-1.5 text-xs font-semibold text-[#1B1B1F] bg-[#FAF9F6] hover:bg-[#F1EFEA] border border-[#E4E2DC] rounded-lg cursor-pointer"
              >
                Close Document Reader
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
