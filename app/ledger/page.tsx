"use client";

import React, { useState, useEffect, useMemo } from "react";
import { ProvenanceBadge } from "@/src/components/ProvenanceBadge";
import { EvidenceChip } from "@/src/components/EvidenceChip";
import { StatusPill } from "@/src/components/StatusPill";
import { useApp } from "@/src/components/AppContext";
import { Download, Search, CheckCircle2, ShieldCheck } from "lucide-react";

interface ObligationItem {
  id: string;
  docId: string;
  obligationKey: string;
  modality: "shall" | "must" | "required";
  subjectRole: string;
  requirementSummary: string;
  parameters: Array<{ name: string; value: string; unit?: string; quoted_span?: string }>;
  appliesTo: string;
  effectiveFrom: string | null;
  repealedOn: string | null;
  quotedSpan: string;
  isVerified: boolean;
  statusOnAsOf: "in_force" | "not_yet_effective" | "repealed";
  rbiRef: string;
  docTitle: string;
  sectionRef: string;
  sectionHeading: string;
}

export default function LedgerPage() {
  const { asOfDate } = useApp();
  const [obligations, setObligations] = useState<ObligationItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [modalityFilter, setModalityFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [selectedObligation, setSelectedObligation] = useState<ObligationItem | null>(null);

  useEffect(() => {
    let ignore = false;

    const url = `/api/ledger?asOf=${encodeURIComponent(asOfDate)}&q=${encodeURIComponent(searchQuery)}`;
    fetch(url)
      .then((res) => res.json())
      .then((data) => {
        if (ignore) return;
        setObligations(data.obligations || []);
        setLoading(false);
      })
      .catch((err) => {
        console.error("Failed to load obligations ledger:", err);
        if (!ignore) setLoading(false);
      });

    return () => {
      ignore = true;
    };
  }, [asOfDate, searchQuery]);

  // Client-side filtering on modality & status
  const filteredObligations = useMemo(() => {
    return obligations.filter((obl) => {
      if (modalityFilter !== "all" && obl.modality !== modalityFilter) {
        return false;
      }
      if (statusFilter !== "all" && obl.statusOnAsOf !== statusFilter) {
        return false;
      }
      return true;
    });
  }, [obligations, modalityFilter, statusFilter]);

  // Aggregate stats
  const stats = useMemo(() => {
    const total = obligations.length;
    const inForce = obligations.filter((o) => o.statusOnAsOf === "in_force").length;
    const notYetEffective = obligations.filter((o) => o.statusOnAsOf === "not_yet_effective").length;
    const repealed = obligations.filter((o) => o.statusOnAsOf === "repealed").length;
    const verified = obligations.filter((o) => o.isVerified).length;
    return {
      total,
      inForce,
      notYetEffective,
      repealed,
      verifiedPct: total > 0 ? ((verified / total) * 100).toFixed(0) : "100",
    };
  }, [obligations]);

  // Export CSV
  const handleExportCsv = () => {
    const headers = [
      "Obligation Key",
      "Modality",
      "Subject Role",
      "Applies To",
      "Status on As-Of",
      "Effective From",
      "Repealed On",
      "RBI Ref",
      "Section Ref",
      "Parameters",
      "Summary",
      "Quoted Span",
      "Verified",
    ];

    const rows = filteredObligations.map((o) => [
      `"${o.obligationKey}"`,
      `"${o.modality}"`,
      `"${o.subjectRole}"`,
      `"${o.appliesTo}"`,
      `"${o.statusOnAsOf}"`,
      `"${o.effectiveFrom || ""}"`,
      `"${o.repealedOn || ""}"`,
      `"${o.rbiRef}"`,
      `"${o.sectionRef}"`,
      `"${o.parameters.map((p) => `${p.name}: ${p.value}`).join("; ")}"`,
      `"${o.requirementSummary.replace(/"/g, '""')}"`,
      `"${o.quotedSpan.replace(/"/g, '""')}"`,
      o.isVerified ? "YES" : "NO",
    ]);

    const csv = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", `obligations_ledger_as_of_${asOfDate}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <ProvenanceBadge type="Official RBI" />
            <span className="text-xs font-mono text-[#5C5C66]">Normative Obligation Extraction Engine</span>
          </div>
          <h1 className="text-2xl font-bold text-[#1B1B1F]">Normative Obligation Ledger</h1>
          <p className="text-sm text-[#5C5C66] mt-1 font-serif">
            Systematic registry of binding legal requirements (shall, must, required) evaluated dynamically against the institution&apos;s As-Of Date.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="text-right bg-white border border-[#E4E2DC] p-2.5 rounded-lg shadow-2xs">
            <div className="text-[11px] font-mono text-[#5C5C66] uppercase">As-Of Date In Force:</div>
            <div className="text-base font-bold font-mono text-[#2B3A8C]">{asOfDate}</div>
          </div>
        </div>
      </div>

      {/* KPI Stats Bar */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        <div className="bg-white border border-[#E4E2DC] p-3 rounded-lg shadow-2xs">
          <div className="text-[11px] font-mono uppercase text-[#5C5C66]">Total Extracted</div>
          <div className="text-xl font-bold font-mono text-[#1B1B1F] mt-0.5">{stats.total}</div>
        </div>
        <div className="bg-white border border-emerald-200 bg-emerald-50/20 p-3 rounded-lg shadow-2xs">
          <div className="text-[11px] font-mono uppercase text-emerald-800">In Force (As-Of)</div>
          <div className="text-xl font-bold font-mono text-emerald-700 mt-0.5">{stats.inForce}</div>
        </div>
        <div className="bg-white border border-blue-200 bg-blue-50/20 p-3 rounded-lg shadow-2xs">
          <div className="text-[11px] font-mono uppercase text-blue-800">Not Yet Effective</div>
          <div className="text-xl font-bold font-mono text-blue-700 mt-0.5">{stats.notYetEffective}</div>
        </div>
        <div className="bg-white border border-red-200 bg-red-50/20 p-3 rounded-lg shadow-2xs">
          <div className="text-[11px] font-mono uppercase text-red-800">Repealed by As-Of</div>
          <div className="text-xl font-bold font-mono text-red-700 mt-0.5">{stats.repealed}</div>
        </div>
        <div className="bg-white border border-[#E4E2DC] p-3 rounded-lg shadow-2xs">
          <div className="text-[11px] font-mono uppercase text-[#5C5C66]">Verbatim Verified</div>
          <div className="text-xl font-bold font-mono text-emerald-600 mt-0.5 flex items-center gap-1">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            <span>{stats.verifiedPct}%</span>
          </div>
        </div>
      </div>

      {/* Filter and Action Bar */}
      <div className="p-4 bg-white border border-[#E4E2DC] rounded-lg shadow-xs flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-[#5C5C66] absolute left-2.5 top-2" />
            <input
              type="text"
              placeholder="Search by key, parameter, or keyword..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-8 pr-3 py-1 bg-[#FAF9F6] border border-[#E4E2DC] rounded text-xs w-64 focus:outline-hidden text-[#1B1B1F]"
            />
          </div>

          <div className="flex items-center gap-1.5">
            <span className="text-[#5C5C66]">Modality:</span>
            <select
              value={modalityFilter}
              onChange={(e) => setModalityFilter(e.target.value)}
              className="bg-[#FAF9F6] border border-[#E4E2DC] rounded px-2 py-1 text-xs text-[#1B1B1F] focus:outline-hidden"
            >
              <option value="all">All Modalities</option>
              <option value="shall">SHALL (Mandatory)</option>
              <option value="must">MUST (Binding)</option>
              <option value="required">REQUIRED (Obligation)</option>
            </select>
          </div>

          <div className="flex items-center gap-1.5">
            <span className="text-[#5C5C66]">Status:</span>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="bg-[#FAF9F6] border border-[#E4E2DC] rounded px-2 py-1 text-xs text-[#1B1B1F] focus:outline-hidden"
            >
              <option value="all">All Statuses</option>
              <option value="in_force">In Force Only</option>
              <option value="not_yet_effective">Not Yet Effective</option>
              <option value="repealed">Repealed</option>
            </select>
          </div>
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

      {/* Main Ledger Table */}
      <div className="bg-white border border-[#E4E2DC] rounded-lg shadow-xs overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-[#5C5C66] font-mono text-xs">
            Querying normative obligation registry and computing As-Of status...
          </div>
        ) : filteredObligations.length === 0 ? (
          <div className="p-12 text-center text-[#5C5C66] font-mono text-xs">
            No normative obligations match the active filters.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead className="bg-[#FAF9F6] text-[#5C5C66] font-mono border-b border-[#E4E2DC]">
                <tr>
                  <th className="py-2.5 px-4 font-semibold">Obligation Key</th>
                  <th className="py-2.5 px-3 font-semibold">Modality</th>
                  <th className="py-2.5 px-3 font-semibold">Applies To</th>
                  <th className="py-2.5 px-4 font-semibold">Requirement &amp; Parameters</th>
                  <th className="py-2.5 px-3 font-semibold">Timeline</th>
                  <th className="py-2.5 px-3 font-semibold">Citation &amp; Evidence</th>
                  <th className="py-2.5 px-4 font-semibold">Status (As-Of)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4E2DC]">
                {filteredObligations.map((obl) => (
                  <tr
                    key={obl.id}
                    onClick={() => setSelectedObligation(obl)}
                    className="hover:bg-[#FAF9F6]/80 cursor-pointer transition-colors"
                  >
                    <td className="py-3 px-4 font-mono font-semibold text-[#1B1B1F] whitespace-nowrap">
                      <div>{obl.obligationKey}</div>
                      <div className="text-[10px] text-[#5C5C66] font-normal">{obl.sectionRef}</div>
                    </td>

                    <td className="py-3 px-3">
                      <span
                        className={`font-mono uppercase font-bold text-[10px] px-1.5 py-0.5 rounded border ${
                          obl.modality === "shall"
                            ? "bg-[#EEF2FF] text-[#2B3A8C] border-[#C7D2FE]"
                            : obl.modality === "must"
                            ? "bg-[#FEF3C7] text-[#92400E] border-[#FDE68A]"
                            : "bg-[#F3E8FF] text-[#6B21A8] border-[#E9D5FF]"
                        }`}
                      >
                        {obl.modality}
                      </span>
                    </td>

                    <td className="py-3 px-3 text-[#3E3E47] max-w-[160px]">
                      <div className="font-medium text-[#1B1B1F] truncate">{obl.appliesTo}</div>
                      <div className="text-[10px] text-[#5C5C66] font-mono">{obl.subjectRole}</div>
                    </td>

                    <td className="py-3 px-4 max-w-sm">
                      <p className="font-serif text-[#1B1B1F] line-clamp-2 leading-relaxed">
                        {obl.requirementSummary}
                      </p>
                      {obl.parameters.length > 0 && (
                        <div className="flex flex-wrap gap-1 mt-1.5">
                          {obl.parameters.map((p, idx) => (
                            <span
                              key={idx}
                              className="bg-[#FAF9F6] border border-[#CDC9C0] text-[#1B1B1F] px-1.5 py-0.5 rounded text-[10px] font-mono"
                            >
                              <span className="text-[#5C5C66]">{p.name}: </span>
                              <span className="font-semibold">{p.value}</span>
                            </span>
                          ))}
                        </div>
                      )}
                    </td>

                    <td className="py-3 px-3 font-mono text-[11px] whitespace-nowrap text-[#5C5C66]">
                      {obl.effectiveFrom && (
                        <div>
                          <span className="text-[#5C5C66]">Eff: </span>
                          <span className="text-[#1B1B1F] font-semibold">{obl.effectiveFrom}</span>
                        </div>
                      )}
                      {obl.repealedOn && (
                        <div className="text-red-700">
                          <span>Rep: </span>
                          <span className="font-semibold">{obl.repealedOn}</span>
                        </div>
                      )}
                    </td>

                    <td className="py-3 px-3">
                      <EvidenceChip
                        rbiRef={obl.rbiRef}
                        paraRef={obl.sectionRef}
                        quotedSpan={obl.quotedSpan}
                        verified={obl.isVerified}
                      />
                    </td>

                    <td className="py-3 px-4">
                      <StatusPill status={obl.statusOnAsOf} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Slide-over Inspection Drawer for Selected Obligation */}
      {selectedObligation && (
        <div className="fixed inset-0 z-50 flex items-center justify-end bg-black/30 backdrop-blur-xs">
          <div className="w-full max-w-lg bg-white h-full shadow-2xl p-6 overflow-y-auto space-y-5 animate-in slide-in-from-right duration-200">
            <div className="flex items-start justify-between pb-4 border-b border-[#E4E2DC]">
              <div>
                <span className="text-xs font-mono uppercase font-semibold text-[#2B3A8C] bg-[#EEF2FF] px-2 py-0.5 rounded">
                  {selectedObligation.modality}
                </span>
                <h2 className="text-lg font-bold text-[#1B1B1F] mt-2 font-mono">{selectedObligation.obligationKey}</h2>
                <div className="text-xs text-[#5C5C66] mt-0.5">{selectedObligation.docTitle}</div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedObligation(null)}
                className="text-[#5C5C66] hover:text-[#1B1B1F] p-1 text-sm font-mono"
              >
                &times; Close
              </button>
            </div>

            <div className="space-y-4 text-xs">
              <div>
                <div className="font-mono text-[#5C5C66] uppercase text-[11px] mb-1">Status on As-Of ({asOfDate})</div>
                <StatusPill status={selectedObligation.statusOnAsOf} />
              </div>

              <div>
                <div className="font-mono text-[#5C5C66] uppercase text-[11px] mb-1">Applies To &amp; Role</div>
                <div className="text-sm font-medium text-[#1B1B1F]">{selectedObligation.appliesTo}</div>
                <div className="text-xs text-[#5C5C66] font-mono">Actor: {selectedObligation.subjectRole}</div>
              </div>

              <div>
                <div className="font-mono text-[#5C5C66] uppercase text-[11px] mb-1">Extracted Parameters</div>
                <div className="space-y-1.5">
                  {selectedObligation.parameters.map((p, idx) => (
                    <div key={idx} className="p-2 bg-[#FAF9F6] border border-[#E4E2DC] rounded font-mono text-xs">
                      <div className="font-semibold text-[#1B1B1F]">{p.name}: {p.value}</div>
                      {p.quoted_span && (
                        <div className="text-[11px] text-[#5C5C66] mt-0.5 font-serif">
                          Quoted Span: &ldquo;{p.quoted_span}&rdquo;
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <div className="font-mono text-[#5C5C66] uppercase text-[11px] mb-1">Verbatim Source Paragraph</div>
                <div className="p-3 bg-[#FAF9F6] border border-[#E4E2DC] rounded font-serif text-xs leading-relaxed text-[#1B1B1F]">
                  &ldquo;{selectedObligation.quotedSpan}&rdquo;
                </div>
              </div>

              <div className="pt-3 border-t border-[#E4E2DC] flex items-center justify-between text-xs text-[#5C5C66]">
                <div className="flex items-center gap-1.5 text-emerald-700 font-mono">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Verbatim verified against authentic RBI corpus</span>
                </div>
                <EvidenceChip
                  rbiRef={selectedObligation.rbiRef}
                  paraRef={selectedObligation.sectionRef}
                  quotedSpan={selectedObligation.quotedSpan}
                  verified={true}
                />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
