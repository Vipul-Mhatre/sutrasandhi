"use client";

import React, { useState } from "react";
import { CheckCircle2, XCircle } from "lucide-react";
import { ProvenanceBadge } from "@/src/components/ProvenanceBadge";
import { EvidenceChip } from "@/src/components/EvidenceChip";
import { SplitDiff } from "@/src/components/SplitDiff";

export default function ImpactPage() {
  const [activeLayer, setActiveLayer] = useState<"all" | "policy" | "process" | "system">("all");

  const impactLinks = [
    {
      id: "imp-01",
      layer: "policy",
      targetTitle: "POL-CR-01: Retail Credit Provisioning & Staging Policy §3.2",
      obligationKey: "OBL_ECL_STAGE1_12M",
      relation: "must_update",
      gapSummary: "Internal policy mandates flat 0.40% incurred loss; 2026 directions require 12-month ECL statistical modeling.",
      rbiRef: "RBI/DOR/2026-27/36",
      rbiPara: "Sec 4(1)(a)",
      targetSpan: "All standard retail home loan accounts shall be provisioned at 0.40% on total outstanding balance.",
      rbiSpan: "Stage 1 Exposures: A 12-month expected credit loss provision shall be recognized from initial recognition.",
      confirmed: true,
    },
    {
      id: "imp-02",
      layer: "process",
      targetTitle: "SOP-CR-04: Month-End Provisioning & Stage Monitoring Workflow",
      obligationKey: "OBL_ECL_STAGE2_SICR",
      relation: "must_update",
      gapSummary: "Current SOP executes DPD calculation only on day 30; ECL requires forward-looking SICR criteria on days 1-30.",
      rbiRef: "RBI/DOR/2026-27/36",
      rbiPara: "Sec 4(1)(b)",
      targetSpan: "Incurred loss classification shall be updated at month-end based strictly on DPD thresholds.",
      rbiSpan: "Where credit risk has increased significantly since initial recognition (SICR), lifetime expected credit losses shall be measured.",
      confirmed: true,
    },
    {
      id: "imp-03",
      layer: "system",
      targetTitle: "Module: Lending Core & Enterprise Finance GL (Batch Engine)",
      obligationKey: "OBL_ECL_STAGE1_12M",
      relation: "must_update",
      gapSummary: "EOC batch engine requires PD/LGD multiplier table and collective impairment ledger sub-accounts.",
      rbiRef: "RBI/DOR/2026-27/36",
      rbiPara: "Sec 4(2)",
      targetSpan: "Standard provision GL head 41002.",
      rbiSpan: "Provisions for Stage 1 and Stage 2 assets shall be reported under collective impairment allowances.",
      confirmed: false,
    },
  ];

  const filteredLinks = activeLayer === "all" ? impactLinks : impactLinks.filter((l) => l.layer === activeLayer);

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <ProvenanceBadge type="AI-proposed" />
            <ProvenanceBadge type="Human-approved" />
          </div>
          <h1 className="text-2xl font-bold text-[#1B1B1F]">Tri-Layer Impact Ripple</h1>
          <p className="text-sm text-[#5C5C66] mt-1 font-serif">
            Parallel specialist mapping across Policy &amp; Legal, Process &amp; SOPs, and Core System Modules.
          </p>
        </div>

        {/* Layer Filters */}
        <div className="flex bg-[#E7E4DC] p-0.5 rounded text-xs font-medium">
          {(["all", "policy", "process", "system"] as const).map((layer) => (
            <button
              key={layer}
              type="button"
              onClick={() => setActiveLayer(layer)}
              className={`px-3 py-1 rounded capitalize transition-colors ${
                activeLayer === layer
                  ? "bg-white text-[#1B1B1F] shadow-xs font-semibold"
                  : "text-[#5C5C66] hover:text-[#1B1B1F]"
              }`}
            >
              {layer}
            </button>
          ))}
        </div>
      </div>

      {/* Impact Link Cards */}
      <div className="space-y-4">
        {filteredLinks.map((item) => (
          <div key={item.id} className="bg-white border border-[#E4E2DC] rounded-lg p-5 shadow-xs space-y-3">
            <div className="flex items-start justify-between">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-[10px] font-mono uppercase font-bold px-2 py-0.5 rounded bg-[#EEF2FF] text-[#2B3A8C]">
                    Layer: {item.layer}
                  </span>
                  <span className="text-xs font-mono font-semibold text-[#DC2626] bg-[#FEF2F2] px-2 py-0.5 rounded border border-[#FECACA]">
                    {item.relation.replace(/_/g, " ").toUpperCase()}
                  </span>
                </div>
                <h3 className="font-bold text-sm text-[#1B1B1F]">{item.targetTitle}</h3>
              </div>

              <div className="flex items-center gap-2">
                {item.confirmed ? (
                  <span className="text-xs font-mono text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded border border-emerald-200 flex items-center gap-1 font-semibold">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Analyst Confirmed</span>
                  </span>
                ) : (
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      className="px-2.5 py-1 text-xs font-medium bg-[#15803D] hover:bg-[#166534] text-white rounded flex items-center gap-1"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Confirm</span>
                    </button>
                    <button
                      type="button"
                      className="px-2.5 py-1 text-xs font-medium bg-white hover:bg-[#FEE2E2] text-rose-700 border border-[#FECACA] rounded flex items-center gap-1"
                    >
                      <XCircle className="w-3.5 h-3.5" />
                      <span>Reject</span>
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Gap Summary */}
            <div className="text-xs bg-[#FAF9F6] p-3 rounded border border-[#E4E2DC]">
              <span className="font-semibold text-[#5C5C66] uppercase text-[10px] mr-2">Identified Compliance Gap:</span>
              <span className="text-[#1B1B1F] font-serif">{item.gapSummary}</span>
            </div>

            {/* Side-by-side gap preview */}
            <SplitDiff
              oldText={item.targetSpan}
              newText={item.rbiSpan}
              oldTitle="Current Internal Provision"
              newTitle="Mandatory RBI Requirement"
            />

            <div className="flex items-center justify-between pt-2 border-t border-[#E4E2DC] text-xs">
              <EvidenceChip rbiRef={item.rbiRef} paraRef={item.rbiPara} quotedSpan={item.rbiSpan} />
              <span className="text-[11px] text-[#5C5C66] font-mono">
                Linked Obligation: <strong className="text-[#1B1B1F]">{item.obligationKey}</strong>
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
