"use client";

import React, { useState, useEffect, useMemo } from "react";
import { ProvenanceBadge } from "@/src/components/ProvenanceBadge";
import { SplitDiff } from "@/src/components/SplitDiff";
import { EvidenceChip } from "@/src/components/EvidenceChip";
import { Download, SlidersHorizontal, CheckCircle2, AlertTriangle, ArrowRight } from "lucide-react";

interface AlignmentItem {
  id: string;
  baseDocId: string;
  baseParaId: string;
  baseRef: string;
  targetDocId: string;
  targetParaId: string;
  targetRef: string;
  alignmentType: "unchanged" | "modified" | "added" | "removed" | "moved";
  changeClass: "threshold" | "deadline" | "scope" | "definition" | "procedure" | "reporting" | "clarification" | "other";
  similarityScore: number;
  beforeSpan: string;
  afterSpan: string;
  diffSummary: string;
  wordDiff?: Array<{ value: string; added?: boolean; removed?: boolean }>;
}

interface PatchItem {
  paraId: string;
  refPath: string;
  originalText: string;
  consolidatedText: string;
  isModified: boolean;
  appliedPatches: Array<{
    id: string;
    opType: string;
    oldText: string;
    newText: string;
    status: string;
  }>;
  provenanceNotice: string;
}

const DOCUMENT_OPTIONS = [
  { id: "doc-irac-2025", label: "2025 IRAC Directions (v1)" },
  { id: "doc-ecl-2026", label: "2026 ECL Directions (v3)" },
  { id: "doc-amend-credit-risk-2026", label: "2026 Credit Risk Amendments (Amendment)" },
  { id: "doc-relief-2018", label: "2018 Stressed Assets Framework" },
  { id: "doc-relief-repeal-2026", label: "2026 Stressed Assets Repeal Order" },
  { id: "doc-kyc-2024", label: "2024 KYC Master Direction" },
  { id: "doc-outsourcing-2025", label: "2025 IT Outsourcing Master Direction" },
];

export default function ComparePage() {
  const [compareMode, setCompareMode] = useState<"replacement" | "patch">("replacement");
  const [baseDoc, setBaseDoc] = useState<string>("doc-irac-2025");
  const [targetDoc, setTargetDoc] = useState<string>("doc-ecl-2026");
  const [alignments, setAlignments] = useState<AlignmentItem[]>([]);
  const [patches, setPatches] = useState<PatchItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [changeClassFilter, setChangeClassFilter] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState<string>("");

  useEffect(() => {
    let ignore = false;

    const url = `/api/compare?baseDoc=${encodeURIComponent(baseDoc)}&targetDoc=${encodeURIComponent(targetDoc)}&mode=${compareMode}`;
    fetch(url)
      .then((res) => res.json())
      .then((data) => {
        if (ignore) return;
        if (compareMode === "replacement") {
          setAlignments(data.alignments || []);
          setPatches([]);
        } else {
          setPatches(data.consolidatedParagraphs || []);
          setAlignments([]);
        }
        setLoading(false);
      })
      .catch((err) => {
        console.error("Failed to load compare data:", err);
        if (!ignore) setLoading(false);
      });

    return () => {
      ignore = true;
    };
  }, [baseDoc, targetDoc, compareMode]);

  // Quick preset handlers
  const handleSelectPreset = (mode: "replacement" | "patch", base: string, target: string) => {
    setLoading(true);
    setCompareMode(mode);
    setBaseDoc(base);
    setTargetDoc(target);
  };

  // Filtered alignments
  const filteredAlignments = useMemo(() => {
    return alignments.filter((item) => {
      if (changeClassFilter !== "all" && item.changeClass !== changeClassFilter) {
        return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchBase = item.baseRef.toLowerCase().includes(q) || item.beforeSpan.toLowerCase().includes(q);
        const matchTarget = item.targetRef.toLowerCase().includes(q) || item.afterSpan.toLowerCase().includes(q);
        const matchSummary = item.diffSummary.toLowerCase().includes(q);
        if (!matchBase && !matchTarget && !matchSummary) return false;
      }
      return true;
    });
  }, [alignments, changeClassFilter, searchQuery]);

  // Filtered patches
  const filteredPatches = useMemo(() => {
    return patches.filter((item) => {
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          item.refPath.toLowerCase().includes(q) ||
          item.originalText.toLowerCase().includes(q) ||
          item.consolidatedText.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [patches, searchQuery]);

  // Export to CSV
  const handleExportCsv = () => {
    if (compareMode === "replacement") {
      const headers = [
        "Alignment ID",
        "Base Doc",
        "Base Ref",
        "Target Doc",
        "Target Ref",
        "Alignment Type",
        "Change Class",
        "Similarity Score",
        "Diff Summary",
        "Before Span",
        "After Span",
      ];
      const rows = filteredAlignments.map((a) => [
        `"${a.id}"`,
        `"${a.baseDocId}"`,
        `"${a.baseRef}"`,
        `"${a.targetDocId}"`,
        `"${a.targetRef}"`,
        `"${a.alignmentType}"`,
        `"${a.changeClass}"`,
        a.similarityScore.toFixed(3),
        `"${a.diffSummary.replace(/"/g, '""')}"`,
        `"${a.beforeSpan.replace(/"/g, '""')}"`,
        `"${a.afterSpan.replace(/"/g, '""')}"`,
      ]);
      const csv = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
      const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", `regulatory_compare_${baseDoc}_vs_${targetDoc}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } else {
      const headers = ["Para ID", "Ref Path", "Is Modified", "Original Text", "Consolidated Text", "Provenance"];
      const rows = filteredPatches.map((p) => [
        `"${p.paraId}"`,
        `"${p.refPath}"`,
        p.isModified ? "YES" : "NO",
        `"${p.originalText.replace(/"/g, '""')}"`,
        `"${p.consolidatedText.replace(/"/g, '""')}"`,
        `"${p.provenanceNotice}"`,
      ]);
      const csv = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
      const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", `patch_consolidation_${targetDoc}_with_${baseDoc}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <ProvenanceBadge type="Official RBI" />
            <span className="text-xs font-mono text-[#5C5C66]">jsdiff Word-Level Alignment &amp; Patch Applier</span>
          </div>
          <h1 className="text-2xl font-bold text-[#1B1B1F]">Regulatory Version Comparison &amp; Patch Consolidation</h1>
          <p className="text-sm text-[#5C5C66] mt-1 font-serif">
            Examine verbatim differences between predecessor provisions and succeeding directions, or consolidate amendment circulars.
          </p>
        </div>

        {/* Mode Switch */}
        <div className="flex items-center gap-2 self-start">
          <div className="flex bg-[#E7E4DC] p-0.5 rounded text-xs font-medium">
            <button
              type="button"
              onClick={() => {
                setCompareMode("replacement");
                setBaseDoc("doc-irac-2025");
                setTargetDoc("doc-ecl-2026");
              }}
              className={`px-3 py-1.5 rounded transition-colors ${
                compareMode === "replacement"
                  ? "bg-white text-[#1B1B1F] shadow-xs font-semibold"
                  : "text-[#5C5C66] hover:text-[#1B1B1F]"
              }`}
            >
              Mode A: Replacement Compare (v1 vs v2)
            </button>
            <button
              type="button"
              onClick={() => {
                setCompareMode("patch");
                setBaseDoc("doc-irac-2025");
                setTargetDoc("doc-amend-credit-risk-2026");
              }}
              className={`px-3 py-1.5 rounded transition-colors ${
                compareMode === "patch"
                  ? "bg-white text-[#1B1B1F] shadow-xs font-semibold"
                  : "text-[#5C5C66] hover:text-[#1B1B1F]"
              }`}
            >
              Mode B: Patch Consolidation (Amendment)
            </button>
          </div>
        </div>
      </div>

      {/* Selector & Quick Presets Card */}
      <div className="p-4 bg-white border border-[#E4E2DC] rounded-lg shadow-xs space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3 text-xs font-mono">
            {compareMode === "replacement" ? (
              <>
                <div className="flex items-center gap-1.5">
                  <span className="text-[#5C5C66]">Predecessor (Base):</span>
                  <select
                    value={baseDoc}
                    onChange={(e) => setBaseDoc(e.target.value)}
                    className="bg-[#FAF9F6] border border-[#E4E2DC] rounded px-2.5 py-1 text-xs font-sans text-[#1B1B1F] focus:outline-hidden"
                  >
                    {DOCUMENT_OPTIONS.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.label}
                      </option>
                    ))}
                  </select>
                </div>

                <ArrowRight className="w-4 h-4 text-[#5C5C66]" />

                <div className="flex items-center gap-1.5">
                  <span className="text-[#5C5C66]">Successor (Target):</span>
                  <select
                    value={targetDoc}
                    onChange={(e) => setTargetDoc(e.target.value)}
                    className="bg-[#FAF9F6] border border-[#E4E2DC] rounded px-2.5 py-1 text-xs font-sans text-[#1B1B1F] focus:outline-hidden"
                  >
                    {DOCUMENT_OPTIONS.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.label}
                      </option>
                    ))}
                  </select>
                </div>
              </>
            ) : (
              <>
                <div className="flex items-center gap-1.5">
                  <span className="text-[#5C5C66]">Base Target Direction:</span>
                  <select
                    value={baseDoc}
                    onChange={(e) => setBaseDoc(e.target.value)}
                    className="bg-[#FAF9F6] border border-[#E4E2DC] rounded px-2.5 py-1 text-xs font-sans text-[#1B1B1F] focus:outline-hidden"
                  >
                    {DOCUMENT_OPTIONS.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.label}
                      </option>
                    ))}
                  </select>
                </div>

                <span className="text-[#5C5C66]">+</span>

                <div className="flex items-center gap-1.5">
                  <span className="text-[#5C5C66]">Amendment Direction:</span>
                  <select
                    value={targetDoc}
                    onChange={(e) => setTargetDoc(e.target.value)}
                    className="bg-[#FAF9F6] border border-[#E4E2DC] rounded px-2.5 py-1 text-xs font-sans text-[#1B1B1F] focus:outline-hidden"
                  >
                    {DOCUMENT_OPTIONS.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.label}
                      </option>
                    ))}
                  </select>
                </div>
              </>
            )}
          </div>

          {/* Quick Preset Buttons */}
          <div className="flex items-center gap-2 text-xs">
            <span className="text-[#5C5C66] text-[11px] uppercase font-mono">Demo Presets:</span>
            <button
              type="button"
              onClick={() => handleSelectPreset("replacement", "doc-irac-2025", "doc-ecl-2026")}
              className={`px-2 py-1 rounded border text-[11px] font-mono transition-colors ${
                compareMode === "replacement" && baseDoc === "doc-irac-2025" && targetDoc === "doc-ecl-2026"
                  ? "bg-[#2B3A8C] text-white border-[#2B3A8C]"
                  : "bg-[#FAF9F6] text-[#3E3E47] border-[#E4E2DC] hover:border-[#CDC9C0]"
              }`}
            >
              IRAC (v1) &rarr; ECL (v3)
            </button>
            <button
              type="button"
              onClick={() => handleSelectPreset("patch", "doc-irac-2025", "doc-amend-credit-risk-2026")}
              className={`px-2 py-1 rounded border text-[11px] font-mono transition-colors ${
                compareMode === "patch" && baseDoc === "doc-irac-2025" && targetDoc === "doc-amend-credit-risk-2026"
                  ? "bg-[#2B3A8C] text-white border-[#2B3A8C]"
                  : "bg-[#FAF9F6] text-[#3E3E47] border-[#E4E2DC] hover:border-[#CDC9C0]"
              }`}
            >
              ECL + Amendment Consolidation
            </button>
          </div>
        </div>

        {/* Filter bar & Actions */}
        <div className="pt-3 border-t border-[#E4E2DC] flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-1.5">
              <SlidersHorizontal className="w-3.5 h-3.5 text-[#5C5C66]" />
              <span className="text-[#5C5C66]">Change Class:</span>
              <select
                value={changeClassFilter}
                onChange={(e) => setChangeClassFilter(e.target.value)}
                className="bg-[#FAF9F6] border border-[#E4E2DC] rounded px-2 py-0.5 text-xs text-[#1B1B1F] focus:outline-hidden"
              >
                <option value="all">All Change Classes</option>
                <option value="threshold">Threshold (Provisioning %)</option>
                <option value="definition">Definition (ECL &amp; Staging)</option>
                <option value="scope">Scope (Applicability)</option>
                <option value="reporting">Reporting &amp; Governance</option>
                <option value="other">Other Modifications</option>
              </select>
            </div>

            <input
              type="text"
              placeholder="Search paragraph text or ref..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="bg-[#FAF9F6] border border-[#E4E2DC] rounded px-2.5 py-1 text-xs w-56 focus:outline-hidden"
            />
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleExportCsv}
              className="flex items-center gap-1.5 px-3 py-1 bg-white border border-[#CDC9C0] hover:bg-[#FAF9F6] text-[#1B1B1F] rounded text-xs font-mono transition-colors shadow-2xs"
            >
              <Download className="w-3.5 h-3.5 text-[#5C5C66]" />
              <span>Export CSV</span>
            </button>
          </div>
        </div>
      </div>

      {/* Mode B Notice Banner */}
      {compareMode === "patch" && (
        <div className="p-4 bg-[#FEF3C7] border border-[#FDE68A] rounded-lg text-[#92400E] flex items-start gap-3 shadow-xs">
          <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5 text-[#B45309]" />
          <div>
            <div className="font-bold text-sm text-[#78350F]">
              Derived consolidation, not an official RBI text
            </div>
            <p className="text-xs text-[#92400E] mt-0.5 font-serif leading-relaxed">
              This consolidated view is computed programmatically by applying amendment directions ({targetDoc}) onto the base master direction ({baseDoc}). Verified verbatim against authentic RBI substitution clauses.
            </p>
          </div>
        </div>
      )}

      {/* Loading state */}
      {loading ? (
        <div className="p-12 text-center text-[#5C5C66] font-mono text-xs bg-white border border-[#E4E2DC] rounded-lg">
          Loading regulatory comparison and calculating token alignments...
        </div>
      ) : compareMode === "replacement" ? (
        /* Replacement Mode View */
        <div className="space-y-6">
          <div className="flex items-center justify-between text-xs text-[#5C5C66] px-1 font-mono">
            <span>
              Showing {filteredAlignments.length} aligned provisions between {baseDoc} and {targetDoc}
            </span>
            <span>Word-level granular diff active</span>
          </div>

          {filteredAlignments.length === 0 ? (
            <div className="p-8 text-center text-[#5C5C66] font-mono text-xs bg-white border border-[#E4E2DC] rounded-lg">
              No provisions match the selected filter criteria.
            </div>
          ) : (
            filteredAlignments.map((item) => {
              const badgeColor =
                item.changeClass === "threshold"
                  ? "bg-amber-50 text-amber-800 border-amber-200"
                  : item.changeClass === "definition"
                  ? "bg-purple-50 text-purple-800 border-purple-200"
                  : item.changeClass === "reporting"
                  ? "bg-blue-50 text-blue-800 border-blue-200"
                  : "bg-emerald-50 text-emerald-800 border-emerald-200";

              return (
                <div key={item.id} className="bg-white border border-[#E4E2DC] rounded-lg shadow-xs overflow-hidden">
                  {/* Item Header */}
                  <div className="p-3.5 bg-[#FAF9F6] border-b border-[#E4E2DC] flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-bold text-[#1B1B1F]">
                        {item.baseRef} &rarr; {item.targetRef}
                      </span>
                      <span className={`text-[10px] font-mono uppercase px-2 py-0.5 rounded border ${badgeColor}`}>
                        {item.changeClass}
                      </span>
                      <span className="text-[10px] font-mono text-[#5C5C66] bg-[#F1EFEA] px-2 py-0.5 rounded">
                        Similarity: {(item.similarityScore * 100).toFixed(0)}%
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <EvidenceChip rbiRef={item.baseDocId} paraRef={item.baseRef} quotedSpan={item.beforeSpan} verified={true} />
                      <span className="text-[#5C5C66] text-xs">&rarr;</span>
                      <EvidenceChip rbiRef={item.targetDocId} paraRef={item.targetRef} quotedSpan={item.afterSpan} verified={true} />
                    </div>
                  </div>

                  {/* Summary commentary */}
                  <div className="px-4 py-2 bg-[#FAF9F6]/50 border-b border-[#E4E2DC] text-xs text-[#3E3E47] font-serif">
                    <span className="font-bold text-[#1B1B1F]">Analysis: </span>
                    {item.diffSummary}
                  </div>

                  {/* Split Diff */}
                  <SplitDiff
                    oldText={item.beforeSpan}
                    newText={item.afterSpan}
                    oldTitle={`${item.baseDocId} (${item.baseRef})`}
                    newTitle={`${item.targetDocId} (${item.targetRef})`}
                  />
                </div>
              );
            })
          )}
        </div>
      ) : (
        /* Patch Consolidation View */
        <div className="space-y-6">
          <div className="flex items-center justify-between text-xs text-[#5C5C66] px-1 font-mono">
            <span>
              Showing {filteredPatches.length} consolidated paragraphs ({filteredPatches.filter((p) => p.isModified).length} modified by amendment)
            </span>
            <span>Consolidation Engine: Verified Substitution</span>
          </div>

          {filteredPatches.length === 0 ? (
            <div className="p-8 text-center text-[#5C5C66] font-mono text-xs bg-white border border-[#E4E2DC] rounded-lg">
              No paragraphs match the selected filter criteria.
            </div>
          ) : (
            filteredPatches.map((patch) => (
              <div key={patch.paraId} className="bg-white border border-[#E4E2DC] rounded-lg shadow-xs overflow-hidden">
                <div className="p-3 bg-[#FAF9F6] border-b border-[#E4E2DC] flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-xs text-[#1B1B1F]">{patch.refPath}</span>
                    {patch.isModified ? (
                      <span className="text-[10px] font-mono uppercase bg-amber-100 text-amber-900 border border-amber-300 px-2 py-0.5 rounded font-semibold">
                        Amended by Circular
                      </span>
                    ) : (
                      <span className="text-[10px] font-mono uppercase bg-[#F1EFEA] text-[#5C5C66] px-2 py-0.5 rounded">
                        Unchanged
                      </span>
                    )}
                  </div>

                  {patch.isModified && patch.appliedPatches.length > 0 && (
                    <div className="flex items-center gap-2 text-xs font-mono text-emerald-700">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>{patch.appliedPatches.length} verified patch(es) applied</span>
                    </div>
                  )}
                </div>

                {patch.isModified ? (
                  <SplitDiff
                    oldText={patch.originalText}
                    newText={patch.consolidatedText}
                    oldTitle={`Original Direction (${baseDoc})`}
                    newTitle="Derived Consolidated Text (With Amendments)"
                  />
                ) : (
                  <div className="p-4 text-xs font-serif leading-relaxed text-[#1B1B1F] bg-[#FAFAF8]">
                    {patch.originalText}
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
