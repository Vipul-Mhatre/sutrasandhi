"use client";

import React from "react";
import { Search } from "lucide-react";
import { ProvenanceBadge } from "@/src/components/ProvenanceBadge";
import { EvidenceChip } from "@/src/components/EvidenceChip";
import { StatusPill } from "@/src/components/StatusPill";
import { useApp } from "@/src/components/AppContext";

export default function LibraryPage() {
  const { asOfDate } = useApp();

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <ProvenanceBadge type="Official RBI" />
          </div>
          <h1 className="text-2xl font-bold text-[#1B1B1F]">RBI Regulatory Library</h1>
          <p className="text-sm text-[#5C5C66] mt-1 font-serif">
            Hierarchical regulatory explorer: Pillars (P1) &rarr; Documents/Chapters (cp1) &rarr; Sub-clauses (cp2) with verified spans.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-2.5 text-[#5C5C66]" />
            <input
              type="text"
              placeholder="TF-IDF Section Search..."
              className="pl-9 pr-4 py-1.5 text-xs bg-white border border-[#E4E2DC] rounded-md w-64 focus:outline-hidden"
            />
          </div>
        </div>
      </div>

      {/* Pillar P1 Card */}
      <div className="bg-white border border-[#E4E2DC] rounded-lg p-5 shadow-xs space-y-4">
        <div className="border-b border-[#E4E2DC] pb-3">
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-[#EEF2FF] text-[#2B3A8C]">
              Pillar P1
            </span>
            <span className="text-xs font-semibold uppercase tracking-wider text-[#5C5C66]">
              Master Direction Domain
            </span>
          </div>
          <h2 className="text-lg font-bold text-[#1B1B1F]">
            Commercial Bank Income Recognition, Asset Classification & Provisioning (IRAC & ECL)
          </h2>
          <p className="text-xs text-[#5C5C66] mt-1 font-serif">
            Governing regulatory framework covering loan provisioning, staging criteria, loss calculations, and prudential disclosures.
          </p>
        </div>

        {/* Versions cp1 */}
        <div className="space-y-3">
          <div className="text-xs font-semibold text-[#5C5C66] uppercase tracking-wider">
            Versioned Regulatory Instruments (cp1)
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* v1 2025 Directions */}
            <div className="p-4 bg-[#FAF9F6] border border-[#E4E2DC] rounded-md space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-gray-200 text-gray-800">
                  v1 (2025 Baseline)
                </span>
                <StatusPill status={asOfDate >= "2027-04-01" ? "repealed" : "in_force"} />
              </div>
              <h3 className="font-semibold text-sm text-[#1B1B1F]">
                IRAC Directions, 2025
              </h3>
              <p className="text-xs font-mono text-[#5C5C66]">
                Ref: DOR.STR.REC.83./21.04.048/2025-26 | 28 Nov 2025
              </p>
              <p className="text-xs text-[#3E3E47] font-serif leading-relaxed">
                Incurred loss regime with static provisioning rates (0.40% Standard, 15% Sub-standard, 25-100% Doubtful).
              </p>
              <div className="pt-2 flex items-center justify-between border-t border-[#E4E2DC]">
                <EvidenceChip rbiRef="DOR.STR.REC.83" paraRef="Chapter II, Para 4" />
                <span className="text-[11px] text-[#5C5C66]">28 Sections (cp2)</span>
              </div>
            </div>

            {/* v3 2026 Directions */}
            <div className="p-4 bg-[#EEF2FF]/40 border border-[#C7D2FE] rounded-md space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-[#2B3A8C] text-white">
                  v3 (2026 ECL Final)
                </span>
                <StatusPill status={asOfDate >= "2027-04-01" ? "in_force" : "not_yet_effective"} />
              </div>
              <h3 className="font-semibold text-sm text-[#1B1B1F]">
                Asset Classification, Provisioning & Income Recognition Directions, 2026
              </h3>
              <p className="text-xs font-mono text-[#5C5C66]">
                Ref: RBI/DOR/2026-27/36 | 27 April 2026 | Effective: 1 April 2027
              </p>
              <p className="text-xs text-[#3E3E47] font-serif leading-relaxed">
                Expected Credit Loss (ECL) tri-stage framework (12-month ECL Stage 1, Lifetime ECL Stage 2 & 3, POCI assets).
              </p>
              <div className="pt-2 flex items-center justify-between border-t border-[#C7D2FE]">
                <EvidenceChip rbiRef="RBI/DOR/2026-27/36" paraRef="Section 3(1)" />
                <span className="text-[11px] text-[#2B3A8C] font-semibold">34 Sections (cp2)</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
