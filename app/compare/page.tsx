"use client";

import React, { useState } from "react";
import { ProvenanceBadge } from "@/src/components/ProvenanceBadge";
import { SplitDiff } from "@/src/components/SplitDiff";
import { EvidenceChip } from "@/src/components/EvidenceChip";

export default function ComparePage() {
  const [compareMode, setCompareMode] = useState<"replacement" | "patch">("replacement");

  const oldIracText = `4. Provisioning Norms for Standard Assets
(1) Banks shall make general provision for standard assets at the following rates:
  (a) Direct advances to agriculture and SME sectors at 0.25 per cent;
  (b) Commercial Real Estate (CRE) sector at 1.00 per cent;
  (c) Housing loans extended at teaser rates at 2.00 per cent;
  (d) All other loans and advances not included above at 0.40 per cent.
(2) The provisions towards standard assets shall not be reckoned for arriving at net NPAs.`;

  const newEclText = `4. Expected Credit Loss Provisioning Framework for Standard Exposures
(1) Banks shall classify all performing financial instruments under Stage 1 or Stage 2:
  (a) Stage 1 Exposures: A 12-month expected credit loss provision shall be recognized from initial recognition;
  (b) Stage 2 Exposures: Where credit risk has increased significantly since initial recognition (SICR), lifetime expected credit losses shall be measured and recognized;
  (c) Standard residential mortgages, commercial real estate, and SME working capital lines must maintain a floor provision of not less than the calibrated risk-weighted percentage.
(2) Provisions for Stage 1 and Stage 2 assets shall be reported under collective impairment allowances.`;

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <ProvenanceBadge type="Official RBI" />
            <span className="text-xs font-mono text-[#5C5C66]">jsdiff Word-Level Alignment</span>
          </div>
          <h1 className="text-2xl font-bold text-[#1B1B1F]">Regulatory Version Comparison (v1 vs v2)</h1>
          <p className="text-sm text-[#5C5C66] mt-1 font-serif">
            Side-by-side split diff and alignment between predecessor regulatory provisions and succeeding directions.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex bg-[#E7E4DC] p-0.5 rounded text-xs font-medium">
            <button
              type="button"
              onClick={() => setCompareMode("replacement")}
              className={`px-3 py-1 rounded transition-colors ${
                compareMode === "replacement"
                  ? "bg-white text-[#1B1B1F] shadow-xs font-semibold"
                  : "text-[#5C5C66] hover:text-[#1B1B1F]"
              }`}
            >
              Mode A: Replacement Compare
            </button>
            <button
              type="button"
              onClick={() => setCompareMode("patch")}
              className={`px-3 py-1 rounded transition-colors ${
                compareMode === "patch"
                  ? "bg-white text-[#1B1B1F] shadow-xs font-semibold"
                  : "text-[#5C5C66] hover:text-[#1B1B1F]"
              }`}
            >
              Mode B: Patch Consolidation
            </button>
          </div>
        </div>
      </div>

      {/* Comparison Selector Card */}
      <div className="p-4 bg-white border border-[#E4E2DC] rounded-lg shadow-xs flex items-center justify-between">
        <div className="flex items-center gap-4 text-xs font-mono">
          <div>
            <span className="text-[#5C5C66] mr-1">Predecessor (v1):</span>
            <span className="font-semibold text-[#1B1B1F] bg-[#FAF9F6] px-2 py-0.5 rounded border border-[#E4E2DC]">
              2025 IRAC Directions (DOR.STR.REC.83)
            </span>
          </div>
          <span className="text-[#5C5C66]">&rarr;</span>
          <div>
            <span className="text-[#5C5C66] mr-1">Successor (v3):</span>
            <span className="font-semibold text-[#2B3A8C] bg-[#EEF2FF] px-2 py-0.5 rounded border border-[#C7D2FE]">
              2026 ECL Directions (RBI/DOR/2026-27/36)
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-[11px] font-mono text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
            Change Class: Methodology Shift &amp; Staging
          </span>
        </div>
      </div>

      {/* Split Diff Component */}
      <SplitDiff
        oldText={oldIracText}
        newText={newEclText}
        oldTitle="2025 IRAC Directions §4 (Incurred Loss)"
        newTitle="2026 ECL Directions §4 (Expected Credit Loss)"
      />

      {/* Citations & Evidence */}
      <div className="flex items-center justify-between text-xs text-[#5C5C66] bg-[#FAF9F6] p-3 rounded border border-[#E4E2DC]">
        <div className="flex items-center gap-3">
          <EvidenceChip rbiRef="DOR.STR.REC.83" paraRef="Chapter II, Para 4" />
          <span>aligned to</span>
          <EvidenceChip rbiRef="RBI/DOR/2026-27/36" paraRef="Chapter II, Section 4" />
        </div>
        <div className="text-[11px] font-mono">
          Verified alignment confidence: <span className="font-semibold text-[#1B1B1F]">0.96 (model-reported)</span>
        </div>
      </div>
    </div>
  );
}
