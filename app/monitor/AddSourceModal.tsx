"use client";

import React, { useState } from "react";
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
} from "lucide-react";

interface AddSourceModalProps {
  isOpen: boolean;
  onClose: () => void;
  activeRegion: string;
  existingDocuments: Array<{ id: string; title: string; ref: string }>;
  onSuccess: (newDoc: { docId: string; parentDocId?: string; title: string }) => void;
}

const REGION_OPTIONS = [
  { id: "SAMA", label: "SAMA (Saudi Arabia)" },
  { id: "CBUAE", label: "CBUAE (UAE)" },
  { id: "RBI", label: "RBI (India)" },
  { id: "Bank of Ghana", label: "Bank of Ghana (Ghana)" },
  { id: "Custom", label: "+ Custom Source / Regulator" },
];

const VERSION_OPTIONS = [
  { id: "v1 (Original)", label: "v1 (Original)" },
  { id: "v2 (Amendment)", label: "v2 (Amendment)" },
  { id: "v3 (Further Amendment)", label: "v3 (Further Amendment)" },
  { id: "Clarification", label: "Clarification" },
];

const DEFAULT_PILLARS = [
  "AI in Credit Decisioning",
  "IRAC_ECL_FRAMEWORK",
  "STRESSED_ASSETS_FRAMEWORK",
  "Consumer Protection Standards",
  "Digital Lending & Algorithmic Risk",
  "Cyber & Information Security",
];

const SAMPLE_TEXT = `1. Use of AI in Credit Decisioning
1.1 Licensed financial institutions utilizing Artificial Intelligence or Machine Learning algorithms for credit scoring and underwriting shall maintain strict human-in-the-loop oversight and verifiable audit trails.
1.2 Where an automated model issues an adverse credit decision, the institution shall provide the customer with key adverse explanatory factors within 5 business days.

2. Model Governance and Validation
2.1 All credit risk models shall undergo independent bias testing across protected consumer demographics on a quarterly basis.
2.2 The Risk Management Committee of the Board shall approve all algorithmic changes prior to production deployment.`;

export function AddSourceModal({
  isOpen,
  onClose,
  activeRegion,
  existingDocuments,
  onSuccess,
}: AddSourceModalProps) {
  const [regulator, setRegulator] = useState<string>(activeRegion || "RBI");
  const [customRegulator, setCustomRegulator] = useState<string>("");
  const [pillarKey, setPillarKey] = useState<string>("AI in Credit Decisioning");
  const [customPillar, setCustomPillar] = useState<string>("");
  const [title, setTitle] = useState<string>("");
  const [refNumber, setRefNumber] = useState<string>("");
  const [versionLabel, setVersionLabel] = useState<string>("v2 (Amendment)");
  const [parentDocId, setParentDocId] = useState<string>(
    existingDocuments.length > 0 ? existingDocuments[0].id : ""
  );
  const [publishedDate, setPublishedDate] = useState<string>(
    new Date().toISOString().split("T")[0]
  );
  const [effectiveDate, setEffectiveDate] = useState<string>("2026-11-01");
  const [inputMode, setInputMode] = useState<"upload" | "paste" | "url">("paste");
  const [content, setContent] = useState<string>(SAMPLE_TEXT);
  const [url, setUrl] = useState<string>("");
  const [fileName, setFileName] = useState<string>("");
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string>("");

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

    const finalRegulator = regulator === "Custom" ? customRegulator.trim() : regulator;
    if (!finalRegulator) {
      setErrorMessage("Please enter a Regulator / Jurisdiction name.");
      return;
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
          regulator: finalRegulator,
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

      onSuccess({
        docId: data.data.docId,
        parentDocId: data.data.parentDocId,
        title: data.data.title,
      });
      onClose();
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
              <h2 className="text-base font-bold text-slate-900">Add Source Document</h2>
              <p className="text-xs text-slate-500">
                Ingest custom circulars or master directions into Supabase with automated diff alignment.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[75vh] overflow-y-auto">
          {errorMessage && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-500" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* Row 1: Regulator & Pillar */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Regulator / Region *
              </label>
              <select
                value={regulator}
                onChange={(e) => setRegulator(e.target.value)}
                className="w-full text-xs bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-blue-500 font-medium"
              >
                {REGION_OPTIONS.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.label}
                  </option>
                ))}
              </select>
              {regulator === "Custom" && (
                <input
                  type="text"
                  placeholder="e.g. MAS (Singapore) or FCA (UK)"
                  value={customRegulator}
                  onChange={(e) => setCustomRegulator(e.target.value)}
                  className="mt-2 w-full text-xs bg-white border border-slate-300 rounded-lg px-3 py-1.5 text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                  required
                />
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Pillar / Topic (P1) *
              </label>
              <select
                value={pillarKey}
                onChange={(e) => setPillarKey(e.target.value)}
                className="w-full text-xs bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-blue-500 font-medium"
              >
                {DEFAULT_PILLARS.map((pil) => (
                  <option key={pil} value={pil}>
                    {pil}
                  </option>
                ))}
                <option value="OTHER">+ Add New Topic...</option>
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

          {/* Row 2: Title & Ref Number */}
          <div className="grid grid-cols-3 gap-4">
            <div className="col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Document Title *
              </label>
              <input
                type="text"
                placeholder="e.g. Master Direction on AI Governance in Credit Underwriting"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full text-xs bg-white border border-slate-300 rounded-lg px-3 py-2 text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Reference Number
              </label>
              <input
                type="text"
                placeholder="e.g. REG/2026-27/89"
                value={refNumber}
                onChange={(e) => setRefNumber(e.target.value)}
                className="w-full text-xs bg-white border border-slate-300 rounded-lg px-3 py-2 text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-blue-500 font-mono"
              />
            </div>
          </div>

          {/* Row 3: Version Label & Parent Link */}
          <div className="grid grid-cols-2 gap-4">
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

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Parent Predecessor Document (Optional)
              </label>
              <select
                value={parentDocId}
                onChange={(e) => setParentDocId(e.target.value)}
                className="w-full text-xs bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-blue-500"
              >
                <option value="">None (Root Node v1)</option>
                {existingDocuments.map((doc) => (
                  <option key={doc.id} value={doc.id}>
                    {doc.title.slice(0, 42)}... ({doc.ref})
                  </option>
                ))}
              </select>
              <p className="text-[10px] text-slate-500 mt-1">
                Links as child in the Regulatory Version Flow graph.
              </p>
            </div>
          </div>

          {/* Row 4: Dates */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Published Date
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
                Effective Date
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
                <Sparkles className="w-3 h-3" /> Auto-sections (cp1) & paragraphs (cp2)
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
                <span>Upload File (HTML/TXT/JSON)</span>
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
                    Extracts headings & numbered clauses into Supabase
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
                  placeholder="https://www.rbi.org.in/Scripts/NotificationUser.aspx?Id=..."
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  className="w-full text-xs font-mono bg-white border border-slate-300 rounded-lg px-3 py-2 text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                  required
                />
                <p className="text-[11px] text-slate-500">
                  Fetches live page text over HTTP and parses regulatory headings and clauses.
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
      </div>
    </div>
  );
}
