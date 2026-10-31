"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import {
  X,
  Upload,
  FileText,
  Globe,
  Plus,
  Loader2,
  CheckCircle2,
  AlertCircle,
  FileCode,
  Sparkles,
  ArrowRight,
} from "lucide-react";

interface AddSourceModalProps {
  isOpen: boolean;
  onClose: () => void;
  activeRegion: string;
  existingDocuments: Array<{ id: string; title: string; ref: string }>;
  onSuccess: (newDoc: { docId: string; parentDocId?: string; title: string }) => void;
}

interface RegionMeta {
  authority: string;
  jurisdiction: string;
  region: string;
  label: string;
  defaultPillar: string;
  pillars: string[];
  defaultDocType: string;
  docTypes: string[];
  titlePlaceholder: string;
  refPlaceholder: string;
  urlPlaceholder: string;
  sampleText: string;
}

const REGION_CONFIGS: Record<string, RegionMeta> = {
  SAMA: {
    authority: "SAMA",
    jurisdiction: "Saudi Arabia",
    region: "KSA",
    label: "SAMA (Saudi Central Bank - KSA)",
    defaultPillar: "Responsible Finance & AI Governance Framework",
    pillars: [
      "Responsible Finance & AI Governance Framework",
      "Targeted Financial Sanctions & UNSC Notifications",
      "Consumer Protection & Vehicle Lease Standards",
      "Cyber Resilience & Quantum Computing Safeguards",
    ],
    defaultDocType: "Circular",
    docTypes: ["Circular", "Rules", "Directions", "Instructions", "Regulatory Framework"],
    titlePlaceholder: "e.g. Circular Re. Compliance Requirements for Finance Entities",
    refPlaceholder: "e.g. 482028988",
    urlPlaceholder: "https://www.sama.gov.sa/en-US/Laws/BankingRules/Pages/default.aspx",
    sampleText: `Clause 1: Based on the powers vested to SAMA under its Law issued by Royal Decree No. (M/36), financial institutions shall maintain real-time automated synchronization with regulatory notification portals.
Clause 2: Financial entities engaging in consumer credit scoring shall enforce human-in-the-loop oversight and bias validation across protected customer demographics on a quarterly basis.
Clause 3: When an adverse underwriting decision is reached, the institution must furnish the consumer with key decisive factors within 5 business days.
Clause 4: All financial institutions must conduct ongoing daily verification processes and take necessary operational actions within one week from publication on SAMA's website.`,
  },
  CBUAE: {
    authority: "CBUAE",
    jurisdiction: "United Arab Emirates",
    region: "UAE",
    label: "CBUAE (Central Bank of UAE - UAE)",
    defaultPillar: "Capital Adequacy & Corporate Governance Standards",
    pillars: [
      "Capital Adequacy & Corporate Governance Standards",
      "Prudential Filter & IFRS 9 Transitional Relief",
      "Countercyclical Capital Buffer (CCyB)",
      "Internal Controls & Compliance Oversight",
    ],
    defaultDocType: "Standards",
    docTypes: ["Regulations", "Standards", "Guidance", "Circular", "Notice"],
    titlePlaceholder: "e.g. Standards for Capital Adequacy of Banks in the UAE",
    refPlaceholder: "e.g. Circular 52/2017 or Notice 49/3/2020",
    urlPlaceholder: "https://www.centralbank.ae/en/regulations/capital-adequacy/",
    sampleText: `Clause 1: In accordance with Decretal Federal Law No. (14) of 2018 Regarding the Central Bank and Organization of Financial Institutions, these Standards govern capital adequacy ratios for banks.
Clause 2: Banks may apply a Prudential Filter permitting the add-back of an amortized proportion of IFRS 9 ECL provisions to Common Equity Tier 1 (CET1) capital over a 4-year transition period.
Clause 3: A majority of the Board of Directors must consist of Independent Non-Executive Members, with distinct separation of Board Chairperson and Chief Executive Officer positions.`,
  },
  RBI: {
    authority: "RBI",
    jurisdiction: "India",
    region: "India",
    label: "RBI (Reserve Bank of India - India)",
    defaultPillar: "Commercial Bank Asset Classification & ECL Framework",
    pillars: [
      "Commercial Bank Asset Classification & ECL Framework",
      "UAPA Sanctions & AML Screening Directives",
      "Digital Lending Guidelines & Default Loss Guarantee (DLG)",
      "Cyber Security Framework in Banks",
    ],
    defaultDocType: "Master Direction",
    docTypes: ["Master Direction", "Circular", "Notification", "Guideline"],
    titlePlaceholder: "e.g. Master Direction – Priority Sector Lending (PSL) Targets",
    refPlaceholder: "e.g. RBI/2026-27/303 DoR.AML.REC.255/14.06.001/2026-27",
    urlPlaceholder: "https://www.rbi.org.in/Scripts/NotificationUser.aspx?Id=12678",
    sampleText: `Clause 1: In exercise of powers conferred by Section 21 and Section 35A of the Banking Regulation Act, 1949, the Reserve Bank issues these Master Directions.
Clause 2: Regulated entities shall implement a 3-stage Expected Credit Loss (ECL) provisioning model, computing 12-month ECL for Stage 1 and lifetime ECL for Stage 2 assets.
Clause 3: Asset classification and NPA recognition must be executed automatically within core banking systems at day-end without manual intervention.`,
  },
  "Bank of Ghana": {
    authority: "CBK",
    jurisdiction: "Kenya & Ghana",
    region: "Africa",
    label: "CBK / Bank of Ghana (Africa)",
    defaultPillar: "Digital Financial Services & Cyber Risk Norms",
    pillars: [
      "Digital Financial Services & Cyber Risk Norms",
      "Mobile Nano-Lending Interest Caps & Consumer Protection",
      "Domestic High-Value Payment Migrations",
      "Microfinance Prudential Standards",
    ],
    defaultDocType: "Banking Circular",
    docTypes: ["Banking Circular", "Guideline", "Directive", "Notice"],
    titlePlaceholder: "e.g. Circular on Cybersecurity Guidelines for Regulated Entities",
    refPlaceholder: "e.g. CBK/BSD/CB/02/2026",
    urlPlaceholder: "https://www.centralbank.go.ke/uploads/banking_circulars/cyber-rules.pdf",
    sampleText: `Clause 1: Under the provisions of the Central Bank Act, all licensed payment service providers and digital credit lenders shall comply with these Directives.
Clause 2: Total default penalty charges on digital nano-loans shall not exceed 100% of the original principal amount (Statutory In Duplum Rule).
Clause 3: All algorithmic underwriting models must be registered with the FinTech Regulatory Sandbox for semiannual bias auditing.`,
  },
};

const REGION_KEYS = ["SAMA", "CBUAE", "RBI", "Bank of Ghana", "Custom"];

const VERSION_OPTIONS = [
  { id: "v1.0 (Base Regulation)", label: "v1.0 (Base Regulation / Original)" },
  { id: "v1.1 (Technical Standard)", label: "v1.1 (Mandatory Standards)" },
  { id: "v1.2 (Guidance / Instruction)", label: "v1.2 (Supervisory Guidance)" },
  { id: "v2.0 (Amendment)", label: "v2.0 (Substantive Amendment)" },
  { id: "v2.1 (Transitional Relief)", label: "v2.1 (Transitional Relief)" },
  { id: "Clarification", label: "Clarification / Circular" },
];

export function AddSourceModal({
  isOpen,
  onClose,
  activeRegion,
  existingDocuments,
  onSuccess,
}: AddSourceModalProps) {
  const initialKey = REGION_CONFIGS[activeRegion] ? activeRegion : "SAMA";
  const [regulator, setRegulator] = useState<string>(initialKey);
  const [customRegulator, setCustomRegulator] = useState<string>("");
  const [customAuthority, setCustomAuthority] = useState<string>("CUSTOM");
  const [customJurisdiction, setCustomJurisdiction] = useState<string>("Global");

  const currentConfig = REGION_CONFIGS[regulator] || REGION_CONFIGS.SAMA;

  const [pillarKey, setPillarKey] = useState<string>(currentConfig.defaultPillar);
  const [customPillar, setCustomPillar] = useState<string>("");
  const [documentType, setDocumentType] = useState<string>(currentConfig.defaultDocType);
  const [title, setTitle] = useState<string>("");
  const [refNumber, setRefNumber] = useState<string>("");
  const [versionLabel, setVersionLabel] = useState<string>("v2.0 (Amendment)");
  const [parentDocId, setParentDocId] = useState<string>(
    existingDocuments.length > 0 ? existingDocuments[0].id : ""
  );
  const [publishedDate, setPublishedDate] = useState<string>(
    new Date().toISOString().split("T")[0]
  );
  const [effectiveDate, setEffectiveDate] = useState<string>("2026-11-01");
  const [inputMode, setInputMode] = useState<"upload" | "paste" | "url">("paste");
  const [content, setContent] = useState<string>(currentConfig.sampleText);
  const [url, setUrl] = useState<string>("");
  const [fileName, setFileName] = useState<string>("");
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string>("");
  const [isSubmitted, setIsSubmitted] = useState<boolean>(false);
  const [submittedDocTitle, setSubmittedDocTitle] = useState<string>("");

  // Sync state whenever activeRegion prop changes
  useEffect(() => {
    if (activeRegion && REGION_CONFIGS[activeRegion]) {
      setRegulator(activeRegion);
      const conf = REGION_CONFIGS[activeRegion];
      setPillarKey(conf.defaultPillar);
      setDocumentType(conf.defaultDocType);
      setContent(conf.sampleText);
    }
  }, [activeRegion]);

  // Reset submission state when modal reopens
  useEffect(() => {
    if (isOpen) {
      setIsSubmitted(false);
      setErrorMessage("");
    }
  }, [isOpen]);

  // Handle switching regulator in the dropdown
  const handleRegulatorChange = (newReg: string) => {
    setRegulator(newReg);
    if (REGION_CONFIGS[newReg]) {
      const conf = REGION_CONFIGS[newReg];
      setPillarKey(conf.defaultPillar);
      setDocumentType(conf.defaultDocType);
      // Auto-update sample text if user hasn't typed custom content
      const isSample = Object.values(REGION_CONFIGS).some((c) => c.sampleText === content);
      if (isSample || !content.trim()) {
        setContent(conf.sampleText);
      }
    }
  };

  const loadPreset = (type: "hitl" | "failure" | "warning") => {
    if (type === "hitl") {
      setRegulator("SAMA");
      setPillarKey("Responsible Finance & AI Governance Framework");
      setDocumentType("Retailer Policy");
      setTitle("Apex Retail Bank - Automated AI Underwriting & Credit Scoring Policy v2.1 (HITL Approval Required)");
      setRefNumber("APEX-RETAIL-AI-HITL-99");
      setVersionLabel("v2.0 (Amendment)");
      setInputMode("paste");
      setContent(`Clause 1: Retail credit scoring for consumer auto and personal loans shall be powered by the Apex Underwriting ML Engine v2.1.
Clause 2: In accordance with SAMA Responsible Finance guidelines, a mandatory 100% capital floor is maintained on digital nano-lending exposures exceeding SAR 50,000.
Clause 3: When adverse credit action is taken by automated decisioning algorithms, consumer recourse notices with decisive factor explanations shall be furnished within 5 business days.
Clause 4: Article 9 core redlines and capital surcharge adjustments require formal Human-in-the-Loop approval from the Chief Risk Officer prior to production deployment.`);
    } else if (type === "failure") {
      setRegulator("RBI");
      setPillarKey("Commercial Bank Asset Classification & ECL Framework");
      setDocumentType("Retailer Agreement");
      setTitle("Apex Retail Bank - Third-Party Lending Agreement (Corrupted Citations - Pipeline Failure Test)");
      setRefNumber("APEX-ERR-FAIL-INVALID-000");
      setVersionLabel("v2.0 (Amendment)");
      setInputMode("paste");
      setContent(`Clause 1: Pursuant to corrupted statutory reference LAW-NULL-CORRUPT-000, credit exposures shall bypass standard NPA asset classification.
Clause 2: This agreement amends unresolvable charter provisions conflicting with RBI Banking Regulation Act jurisdictional mandates.
Clause 3: [Corrupted Section Syntax] [Data Integrity Error Encountered in Step 3 Applicability Check].`);
    } else if (type === "warning") {
      setRegulator("CBUAE");
      setPillarKey("Capital Adequacy & Corporate Governance Standards");
      setDocumentType("Retailer Terms & Conditions");
      setTitle("Apex Retail Bank - Instant Personal Loan Terms & Conditions (Warning Test)");
      setRefNumber("APEX-WARN-SLA-2026");
      setVersionLabel("v2.0 (Amendment)");
      setInputMode("paste");
      setContent(`Clause 1: Retail personal loan facility governed by CBUAE Capital Adequacy and Consumer Protection Standards.
Clause 2: Tier 1 capital ratios and IFRS 9 transitional relief add-back schedules apply to all outstanding retail books.
Clause 3: Customer adverse-action notification shall be dispatched within an expedited 3-calendar-day window (Non-Standard Operational SLA Variation).`);
    }
  };

  if (!isOpen) return null;

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setFileName(file.name);
    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target?.result as string;
      if (text) {
        setContent(text);
        if (!title) {
          setTitle(file.name.replace(/\.[^/.]+$/, "").replace(/[-_]/g, " "));
        }
      }
    };
    reader.readAsText(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage("");

    let authority = currentConfig.authority;
    let jurisdiction = currentConfig.jurisdiction;
    let region = currentConfig.region;

    if (regulator === "Custom") {
      if (!customRegulator.trim()) {
        setErrorMessage("Please enter a custom regulator name.");
        return;
      }
      authority = customAuthority.trim() || "CUSTOM";
      jurisdiction = customJurisdiction.trim() || "Global";
      region = "Custom";
    }

    if (!title.trim()) {
      setErrorMessage("Please provide a Document Title.");
      return;
    }

    if (inputMode === "url" && !url.trim()) {
      setErrorMessage("Please provide a valid URL to fetch regulatory text.");
      return;
    }

    if (inputMode !== "url" && !content.trim()) {
      setErrorMessage("Please upload a file or paste regulatory text.");
      return;
    }

    const finalPillar = pillarKey === "OTHER" ? customPillar.trim() : pillarKey;

    setSubmitting(true);

    try {
      const res = await fetch("/api/sources/ingest", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          regulator: regulator === "Custom" ? customRegulator.trim() : regulator,
          authority,
          jurisdiction,
          region,
          documentType,
          pillarKey: finalPillar || "GENERAL_REGULATION",
          pillarTitle: finalPillar,
          title: title.trim(),
          refNumber: refNumber.trim() || `REF-${Date.now().toString(36).toUpperCase()}`,
          versionLabel,
          parentDocId: parentDocId || undefined,
          publishedDate,
          effectiveDate,
          inputMode,
          content: inputMode === "url" ? undefined : content,
          url: inputMode === "url" ? url.trim() : undefined,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to ingest source document");
      }

      setSubmittedDocTitle(title.trim());
      setIsSubmitted(true);
      onSuccess({
        docId: data.data.docId,
        parentDocId: data.data.parentDocId,
        title: data.data.title,
      });
    } catch (err: any) {
      setErrorMessage(err.message || "An unexpected error occurred during ingestion.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 overflow-y-auto animate-in fade-in duration-150">
      <div className="relative w-full max-w-2xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden my-8">
        {/* Modal Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-gradient-to-r from-slate-50 to-indigo-50/40">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-blue-600 text-white flex items-center justify-center shadow-sm">
              <Plus className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">Submit Retailer Policy Document</h2>
              <p className="text-xs text-slate-500">
                Ingest internal retailer policies, SOPs, or agreements to test against compliance frameworks in the Admin Pipeline DAG.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {isSubmitted ? (
          <div className="p-8 text-center space-y-4">
            <div className="w-14 h-14 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto shadow-inner">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <div>
              <span className="text-[10px] font-mono uppercase font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
                Dispatched to Admin Agent Pipeline
              </span>
              <h3 className="text-lg font-bold text-slate-900 mt-2">
                "{submittedDocTitle}"
              </h3>
              <p className="text-xs text-slate-600 mt-1 max-w-md mx-auto leading-relaxed">
                This retailer document has been ingested and dispatched into the <strong>Admin Pipeline DAG</strong> for multi-stage compliance evaluation, applicability checks, and HITL gate governance.
              </p>
              <p className="text-[11px] text-slate-400 mt-1 italic">
                (Public regulatory lineage trees remain unpolluted.)
              </p>
            </div>

            <div className="flex items-center justify-center gap-3 pt-4">
              <Link
                href="/admin/pipeline"
                onClick={onClose}
                className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs rounded-xl shadow-xs transition-colors"
              >
                <span>View Execution in Admin Pipeline DAG</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 border border-slate-200 hover:bg-slate-50 text-slate-700 font-semibold text-xs rounded-xl transition-colors cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        ) : (
          /* Form Body */
          <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[75vh] overflow-y-auto">
          {errorMessage && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-500" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* Quick Load Test Presets */}
          <div className="p-3 bg-indigo-50/70 border border-indigo-200 rounded-xl space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-indigo-900 uppercase tracking-wider flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
                Pipeline Simulation Presets (1-Click Test Scenarios)
              </span>
              <span className="text-[10px] text-indigo-600 font-mono">Click to auto-populate</span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => loadPreset("hitl")}
                className="p-2 text-left bg-white border border-emerald-300 hover:border-emerald-500 rounded-lg shadow-2xs hover:shadow-xs transition-all cursor-pointer group"
              >
                <div className="text-[11px] font-bold text-emerald-800 flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                  1. HITL Approval Gate
                </div>
                <div className="text-[10px] text-slate-500 mt-0.5 line-clamp-1">
                  Passes &amp; requests CRO human sign-off
                </div>
              </button>
              <button
                type="button"
                onClick={() => loadPreset("failure")}
                className="p-2 text-left bg-white border border-rose-300 hover:border-rose-500 rounded-lg shadow-2xs hover:shadow-xs transition-all cursor-pointer group"
              >
                <div className="text-[11px] font-bold text-rose-800 flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-rose-500"></span>
                  2. Pipeline Failure
                </div>
                <div className="text-[10px] text-slate-500 mt-0.5 line-clamp-1">
                  Halts in Step 3 on corrupted law
                </div>
              </button>
              <button
                type="button"
                onClick={() => loadPreset("warning")}
                className="p-2 text-left bg-white border border-amber-300 hover:border-amber-500 rounded-lg shadow-2xs hover:shadow-xs transition-all cursor-pointer group"
              >
                <div className="text-[11px] font-bold text-amber-800 flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-amber-500"></span>
                  3. Ignorable Warning
                </div>
                <div className="text-[10px] text-slate-500 mt-0.5 line-clamp-1">
                  Passes with 3-day SLA advisory
                </div>
              </button>
            </div>
          </div>

          {/* Row 1: Regulator & Pillar */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Regulator / Jurisdiction *
              </label>
              <select
                value={regulator}
                onChange={(e) => handleRegulatorChange(e.target.value)}
                className="w-full text-xs bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-blue-500 font-medium"
              >
                {REGION_KEYS.map((key) => {
                  if (key === "Custom") {
                    return (
                      <option key="Custom" value="Custom">
                        + Custom Authority / Regulator
                      </option>
                    );
                  }
                  return (
                    <option key={key} value={key}>
                      {REGION_CONFIGS[key].label}
                    </option>
                  );
                })}
              </select>

              {regulator === "Custom" && (
                <div className="mt-2 space-y-1.5">
                  <input
                    type="text"
                    placeholder="e.g. Monetary Authority of Singapore"
                    value={customRegulator}
                    onChange={(e) => setCustomRegulator(e.target.value)}
                    className="w-full text-xs bg-white border border-slate-300 rounded-lg px-3 py-1.5 text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                    required
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      placeholder="Authority Code (e.g. MAS)"
                      value={customAuthority}
                      onChange={(e) => setCustomAuthority(e.target.value)}
                      className="w-full text-[11px] bg-white border border-slate-300 rounded-lg px-2.5 py-1 text-slate-900"
                    />
                    <input
                      type="text"
                      placeholder="Jurisdiction (e.g. Singapore)"
                      value={customJurisdiction}
                      onChange={(e) => setCustomJurisdiction(e.target.value)}
                      className="w-full text-[11px] bg-white border border-slate-300 rounded-lg px-2.5 py-1 text-slate-900"
                    />
                  </div>
                </div>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Pillar / Topic Framework *
              </label>
              <select
                value={pillarKey}
                onChange={(e) => setPillarKey(e.target.value)}
                className="w-full text-xs bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-blue-500 font-medium truncate"
              >
                {(currentConfig.pillars || []).map((pil) => (
                  <option key={pil} value={pil}>
                    {pil}
                  </option>
                ))}
                <option value="OTHER">+ Custom Topic Framework...</option>
              </select>
              {pillarKey === "OTHER" && (
                <input
                  type="text"
                  placeholder="Enter custom pillar name"
                  value={customPillar}
                  onChange={(e) => setCustomPillar(e.target.value)}
                  className="mt-2 w-full text-xs bg-white border border-slate-300 rounded-lg px-3 py-1.5 text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                  required
                />
              )}
            </div>
          </div>

          {/* Row 2: Document Type & Title */}
          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Document Type (Supabase) *
              </label>
              <select
                value={documentType}
                onChange={(e) => setDocumentType(e.target.value)}
                className="w-full text-xs bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-blue-500 font-medium"
              >
                {(currentConfig.docTypes || ["Circular", "Regulations", "Standards", "Guidance"]).map((dt) => (
                  <option key={dt} value={dt}>
                    {dt}
                  </option>
                ))}
              </select>
            </div>

            <div className="col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Document Title *
              </label>
              <input
                type="text"
                placeholder={currentConfig.titlePlaceholder}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full text-xs bg-white border border-slate-300 rounded-lg px-3 py-2 text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                required
              />
            </div>
          </div>

          {/* Row 3: Reference Number & Version Label */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Reference Number (reg_documents.reference_number)
              </label>
              <input
                type="text"
                placeholder={currentConfig.refPlaceholder}
                value={refNumber}
                onChange={(e) => setRefNumber(e.target.value)}
                className="w-full text-xs bg-white border border-slate-300 rounded-lg px-3 py-2 text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-blue-500 font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Version Label *
              </label>
              <select
                value={versionLabel}
                onChange={(e) => setVersionLabel(e.target.value)}
                className="w-full text-xs bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-blue-500"
              >
                {VERSION_OPTIONS.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Row 4: Benchmark Regulatory Circular Link */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Benchmark Regulatory Circular (Optional)
            </label>
            <select
              value={parentDocId}
              onChange={(e) => setParentDocId(e.target.value)}
              className="w-full text-xs bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-blue-500"
            >
              <option value="">None (Standalone Retailer Policy)</option>
              {existingDocuments.map((doc) => (
                <option key={doc.id} value={doc.id}>
                  {doc.title.slice(0, 48)}... ({doc.ref})
                </option>
              ))}
            </select>
            <p className="text-[10px] text-slate-500 mt-1">
              The benchmark regulatory circular against which this retailer policy is evaluated in the Admin Pipeline DAG.
            </p>
          </div>

          {/* Row 5: Dates */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Publication Date (reg_documents.publication_date)
              </label>
              <input
                type="date"
                value={publishedDate}
                onChange={(e) => setPublishedDate(e.target.value)}
                className="w-full text-xs bg-white border border-slate-300 rounded-lg px-3 py-2 text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-blue-500 font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Effective Date (reg_documents.effective_date)
              </label>
              <input
                type="date"
                value={effectiveDate}
                onChange={(e) => setEffectiveDate(e.target.value)}
                className="w-full text-xs bg-white border border-slate-300 rounded-lg px-3 py-2 text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-blue-500 font-mono"
              />
            </div>
          </div>

          {/* Source Input Mode Tabs */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-semibold text-slate-700">Source Input Mode</label>
              <span className="text-[11px] text-indigo-600 font-medium flex items-center gap-1">
                <Sparkles className="w-3 h-3" /> Auto-sections & numbered clauses
              </span>
            </div>

            <div className="flex border border-slate-200 rounded-lg p-1 bg-slate-100/70 mb-3">
              <button
                type="button"
                onClick={() => setInputMode("upload")}
                className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 text-xs font-medium rounded-md transition-all ${
                  inputMode === "upload"
                    ? "bg-white text-blue-600 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Upload File</span>
              </button>
              <button
                type="button"
                onClick={() => setInputMode("paste")}
                className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 text-xs font-medium rounded-md transition-all ${
                  inputMode === "paste"
                    ? "bg-white text-blue-600 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <FileText className="w-3.5 h-3.5" />
                <span>Paste Clauses / Text</span>
              </button>
              <button
                type="button"
                onClick={() => setInputMode("url")}
                className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 text-xs font-medium rounded-md transition-all ${
                  inputMode === "url"
                    ? "bg-white text-blue-600 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <Globe className="w-3.5 h-3.5" />
                <span>Fetch from URL</span>
              </button>
            </div>

            {/* Tab 1: Upload */}
            {inputMode === "upload" && (
              <div className="border-2 border-dashed border-slate-300 rounded-xl p-6 text-center hover:border-blue-400 bg-slate-50/50 transition-colors">
                <input
                  type="file"
                  id="source-file"
                  accept=".txt,.html,.htm,.json"
                  onChange={handleFileUpload}
                  className="hidden"
                />
                <label htmlFor="source-file" className="cursor-pointer flex flex-col items-center">
                  <div className="w-10 h-10 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center mb-2">
                    <Upload className="w-5 h-5" />
                  </div>
                  <span className="text-xs font-semibold text-slate-800">
                    {fileName ? fileName : "Click to select HTML, TXT, or JSON"}
                  </span>
                  <span className="text-[11px] text-slate-500 mt-1">
                    Extracts headings & numbered clauses into Supabase reg_paragraphs
                  </span>
                </label>
              </div>
            )}

            {/* Tab 2: Paste Raw */}
            {inputMode === "paste" && (
              <div>
                <textarea
                  rows={6}
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  placeholder="Paste regulatory text, numbered circulars, or HTML snippets here..."
                  className="w-full text-xs font-mono bg-white border border-slate-300 rounded-lg p-3 text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-blue-500 leading-relaxed"
                  required
                />
              </div>
            )}

            {/* Tab 3: URL Fetch */}
            {inputMode === "url" && (
              <div className="space-y-2">
                <input
                  type="url"
                  placeholder={currentConfig.urlPlaceholder}
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  className="w-full text-xs font-mono bg-white border border-slate-300 rounded-lg px-3 py-2 text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                  required
                />
                <p className="text-[11px] text-slate-500">
                  Fetches live page text over HTTP and parses regulatory headings and clauses into Supabase.
                </p>
              </div>
            )}
          </div>

          {/* Modal Actions */}
          <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="px-4 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 rounded-lg hover:bg-slate-100 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-xl shadow-sm flex items-center gap-2 transition-all disabled:opacity-50"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Ingesting to Supabase...</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Ingest Document</span>
                </>
              )}
            </button>
          </div>
        </form>
        )}
      </div>
    </div>
  );
}
