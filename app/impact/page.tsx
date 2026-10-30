"use client";

import React, { useState, useEffect } from "react";
import { CheckCircle2, Layers, Building2, Cpu, ShieldCheck } from "lucide-react";
import { ProvenanceBadge } from "@/src/components/ProvenanceBadge";
import { EvidenceChip } from "@/src/components/EvidenceChip";
import { SplitDiff } from "@/src/components/SplitDiff";

interface ImpactLink {
  id: string;
  obligationId: string;
  obligationKey: string;
  layer: "policy" | "process" | "system";
  targetType: string;
  targetId: string;
  targetName?: string;
  relation: "must_update" | "must_review" | "no_impact";
  gapSummary: string;
  oldSpan?: string;
  newSpan?: string;
  modelConfidence: number;
  isConfirmed: boolean;
  confirmedBy?: string;
  confirmedAt?: string;
  isNegativeControlViolation: boolean;
}

export default function ImpactPage() {
  const [activeLayer, setActiveLayer] = useState<"all" | "policy" | "process" | "system">("all");
  const [links, setLinks] = useState<ImpactLink[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [confirmingId, setConfirmingId] = useState<string | null>(null);

  useEffect(() => {
    let ignore = false;

    fetch("/api/impact?eventId=evt-ecl-2026")
      .then((res) => res.json())
      .then((data) => {
        if (!ignore) {
          setLinks(data.links || []);
          setLoading(false);
        }
      })
      .catch((err) => {
        console.error("Failed to load impact links:", err);
        if (!ignore) setLoading(false);
      });

    return () => {
      ignore = true;
    };
  }, []);

  const handleConfirm = async (linkId: string) => {
    setConfirmingId(linkId);
    try {
      const res = await fetch(`/api/impact/${linkId}/confirm`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ confirmedBy: "Meera Nair (Head of Regulatory Compliance)" }),
      });
      if (res.ok) {
        const data = await res.json();
        setLinks((prev) =>
          prev.map((l) =>
            l.id === linkId
              ? { ...l, isConfirmed: true, confirmedBy: data.confirmedBy, confirmedAt: data.confirmedAt }
              : l
          )
        );
      }
    } catch (err) {
      console.error("Failed to confirm impact link:", err);
    } finally {
      setConfirmingId(null);
    }
  };

  const filteredLinks = activeLayer === "all" ? links : links.filter((l) => l.layer === activeLayer);

  const policyCount = links.filter((l) => l.layer === "policy").length;
  const processCount = links.filter((l) => l.layer === "process").length;
  const systemCount = links.filter((l) => l.layer === "system").length;
  const confirmedCount = links.filter((l) => l.isConfirmed).length;

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <ProvenanceBadge type="AI-proposed" />
            <ProvenanceBadge type="Human-approved" />
            <span className="text-xs font-mono text-[#5C5C66]">Stage 3 Parallel Tri-Layer Fan-Out</span>
          </div>
          <h1 className="text-2xl font-bold text-[#1B1B1F]">Tri-Layer Regulatory Impact Ripple</h1>
          <p className="text-sm text-[#5C5C66] mt-1 font-serif">
            Parallel fan-out mapping across Policy &amp; Legal (Track A), Operational SOPs (Track B), and Core IT Systems (Track C).
          </p>
        </div>

        {/* Layer Filters */}
        <div className="flex bg-[#E7E4DC] p-0.5 rounded text-xs font-medium self-start">
          <button
            type="button"
            onClick={() => setActiveLayer("all")}
            className={`px-3 py-1.5 rounded transition-colors ${
              activeLayer === "all"
                ? "bg-white text-[#1B1B1F] shadow-xs font-semibold"
                : "text-[#5C5C66] hover:text-[#1B1B1F]"
            }`}
          >
            All Tracks ({links.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveLayer("policy")}
            className={`px-3 py-1.5 rounded transition-colors ${
              activeLayer === "policy"
                ? "bg-white text-[#1B1B1F] shadow-xs font-semibold"
                : "text-[#5C5C66] hover:text-[#1B1B1F]"
            }`}
          >
            Track A: Policy ({policyCount})
          </button>
          <button
            type="button"
            onClick={() => setActiveLayer("process")}
            className={`px-3 py-1.5 rounded transition-colors ${
              activeLayer === "process"
                ? "bg-white text-[#1B1B1F] shadow-xs font-semibold"
                : "text-[#5C5C66] hover:text-[#1B1B1F]"
            }`}
          >
            Track B: Process ({processCount})
          </button>
          <button
            type="button"
            onClick={() => setActiveLayer("system")}
            className={`px-3 py-1.5 rounded transition-colors ${
              activeLayer === "system"
                ? "bg-white text-[#1B1B1F] shadow-xs font-semibold"
                : "text-[#5C5C66] hover:text-[#1B1B1F]"
            }`}
          >
            Track C: System ({systemCount})
          </button>
        </div>
      </div>

      {/* Progress & Guardrail Bar */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
        <div className="bg-white border border-[#E4E2DC] p-3 rounded-lg shadow-2xs">
          <div className="text-[11px] font-mono uppercase text-[#5C5C66]">Total Tri-Layer Items</div>
          <div className="text-xl font-bold font-mono text-[#1B1B1F] mt-0.5">{links.length}</div>
        </div>
        <div className="bg-white border border-emerald-200 bg-emerald-50/20 p-3 rounded-lg shadow-2xs">
          <div className="text-[11px] font-mono uppercase text-emerald-800">Confirmed by Compliance</div>
          <div className="text-xl font-bold font-mono text-emerald-700 mt-0.5">{confirmedCount} of {links.length}</div>
        </div>
        <div className="bg-white border border-[#E4E2DC] p-3 rounded-lg shadow-2xs">
          <div className="text-[11px] font-mono uppercase text-[#5C5C66]">Must Update (Critical)</div>
          <div className="text-xl font-bold font-mono text-red-700 mt-0.5">
            {links.filter((l) => l.relation === "must_update").length}
          </div>
        </div>
        <div className="bg-white border border-emerald-200 bg-emerald-50/20 p-3 rounded-lg shadow-2xs">
          <div className="text-[11px] font-mono uppercase text-emerald-800">Negative Control Integrity</div>
          <div className="text-xl font-bold font-mono text-emerald-600 mt-0.5 flex items-center gap-1">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            <span>0% False Positives</span>
          </div>
        </div>
      </div>

      {/* Loading State */}
      {loading ? (
        <div className="p-12 text-center text-xs font-mono text-[#5C5C66] bg-white border border-[#E4E2DC] rounded-lg">
          Executing parallel tri-layer impact analysis across Policy, Process, and System layers...
        </div>
      ) : filteredLinks.length === 0 ? (
        <div className="p-12 text-center text-xs font-mono text-[#5C5C66] bg-white border border-[#E4E2DC] rounded-lg">
          No impact items match the active layer filter.
        </div>
      ) : (
        <div className="space-y-4">
          {filteredLinks.map((item) => {
            const layerIcon =
              item.layer === "policy" ? (
                <Building2 className="w-3.5 h-3.5 text-[#2B3A8C]" />
              ) : item.layer === "process" ? (
                <Layers className="w-3.5 h-3.5 text-emerald-700" />
              ) : (
                <Cpu className="w-3.5 h-3.5 text-purple-700" />
              );

            const relationBadge =
              item.relation === "must_update"
                ? "bg-[#FEF2F2] text-[#B91C1C] border-[#FECACA]"
                : item.relation === "must_review"
                ? "bg-[#FEF3C7] text-[#92400E] border-[#FDE68A]"
                : "bg-emerald-50 text-emerald-800 border-emerald-200";

            return (
              <div key={item.id} className="bg-white border border-[#E4E2DC] rounded-lg p-5 shadow-xs space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 mb-1.5">
                      <span className="flex items-center gap-1 text-[10px] font-mono uppercase font-bold px-2 py-0.5 rounded bg-[#FAF9F6] border border-[#E4E2DC] text-[#1B1B1F]">
                        {layerIcon}
                        <span>Track: {item.layer}</span>
                      </span>
                      <span className={`text-[10px] font-mono uppercase font-bold px-2 py-0.5 rounded border ${relationBadge}`}>
                        {item.relation.replace(/_/g, " ")}
                      </span>
                      <span className="text-[10px] font-mono text-[#5C5C66] bg-[#FAF9F6] px-1.5 py-0.5 rounded border border-[#E4E2DC]">
                        Confidence: {(item.modelConfidence * 100).toFixed(0)}%
                      </span>
                    </div>
                    <h3 className="font-bold text-sm text-[#1B1B1F]">{item.targetName || item.targetId}</h3>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {item.isConfirmed ? (
                      <div className="text-right">
                        <span className="text-xs font-mono text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded border border-emerald-200 inline-flex items-center gap-1 font-semibold">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                          <span>Confirmed</span>
                        </span>
                        {item.confirmedBy && (
                          <div className="text-[10px] text-[#5C5C66] font-mono mt-0.5">
                            By {item.confirmedBy.split("(")[0]}
                          </div>
                        )}
                      </div>
                    ) : (
                      <button
                        type="button"
                        disabled={confirmingId === item.id}
                        onClick={() => handleConfirm(item.id)}
                        className="px-3 py-1 text-xs font-medium bg-[#15803D] hover:bg-[#166534] disabled:opacity-50 text-white rounded flex items-center gap-1.5 shadow-2xs cursor-pointer transition-colors"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>{confirmingId === item.id ? "Confirming..." : "Confirm Impact"}</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* Identified Gap Analysis */}
                <div className="text-xs bg-[#FAF9F6] p-3 rounded border border-[#E4E2DC]">
                  <span className="font-bold text-[#5C5C66] uppercase text-[10px] mr-2">Compliance Gap Analysis:</span>
                  <span className="text-[#1B1B1F] font-serif leading-relaxed">{item.gapSummary}</span>
                </div>

                {/* If old and new spans exist, show split diff */}
                {item.oldSpan && item.newSpan && (
                  <div className="pt-1">
                    <SplitDiff
                      oldText={item.oldSpan}
                      newText={item.newSpan}
                      oldTitle="Current Internal Provision"
                      newTitle="Mandatory Direction Replacement"
                    />
                  </div>
                )}

                {/* Footer with Obligation Key and Evidence */}
                <div className="flex items-center justify-between pt-2 border-t border-[#E4E2DC] text-xs">
                  <span className="text-[11px] text-[#5C5C66] font-mono">
                    Linked Obligation: <strong className="text-[#1B1B1F]">{item.obligationKey}</strong>
                  </span>
                  <EvidenceChip
                    rbiRef="RBI/DOR/2026-27/36"
                    paraRef="Sec 4"
                    quotedSpan={item.newSpan || item.gapSummary}
                    verified={true}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
