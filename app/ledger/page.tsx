"use client";

import React, { useState } from "react";
import { ProvenanceBadge } from "@/src/components/ProvenanceBadge";
import { EvidenceChip } from "@/src/components/EvidenceChip";
import { StatusPill } from "@/src/components/StatusPill";
import { useApp } from "@/src/components/AppContext";

export default function LedgerPage() {
  const { asOfDate } = useApp();
  const [filterQuery, setFilterQuery] = useState("");

  const obligations = [
    {
      id: "obl-01",
      key: "OBL_ECL_STAGE1_12M",
      modality: "shall",
      appliesTo: "Commercial Banks (Retail & Commercial Lending)",
      requirement: "Measure 12-month expected credit losses on all financial instruments at initial recognition (Stage 1).",
      parameters: [{ name: "Horizon", value: "12 months" }, { name: "Stage", value: "1" }],
      effectiveFrom: "2027-04-01",
      rbiRef: "RBI/DOR/2026-27/36",
      paraRef: "Sec 4(1)(a)",
      span: "Stage 1 Exposures: A 12-month expected credit loss provision shall be recognized from initial recognition",
      verified: true,
    },
    {
      id: "obl-02",
      key: "OBL_ECL_STAGE2_SICR",
      modality: "shall",
      appliesTo: "Commercial Banks (Loans & Advances)",
      requirement: "Recognize lifetime expected credit losses where significant increase in credit risk (SICR) is identified.",
      parameters: [{ name: "Trigger", value: "30+ DPD or qualitative SICR" }, { name: "Horizon", value: "Lifetime" }],
      effectiveFrom: "2027-04-01",
      rbiRef: "RBI/DOR/2026-27/36",
      paraRef: "Sec 4(1)(b)",
      span: "Where credit risk has increased significantly since initial recognition (SICR), lifetime expected credit losses shall be measured",
      verified: true,
    },
    {
      id: "obl-03",
      key: "OBL_IRAC_LEGACY_STD_PROV",
      modality: "shall",
      appliesTo: "Commercial Banks",
      requirement: "Make general provision for standard assets at 0.40% across unspecified advances.",
      parameters: [{ name: "Rate", value: "0.40%" }],
      effectiveFrom: "2025-11-28",
      repealedOn: "2027-04-01",
      rbiRef: "DOR.STR.REC.83./2025-26",
      paraRef: "Para 4(1)(d)",
      span: "All other loans and advances not included above at 0.40 per cent",
      verified: true,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <ProvenanceBadge type="Official RBI" />
            <span className="text-xs font-mono text-[#5C5C66]">Normative Extraction Pipeline</span>
          </div>
          <h1 className="text-2xl font-bold text-[#1B1B1F]">Normative Obligation Ledger</h1>
          <p className="text-sm text-[#5C5C66] mt-1 font-serif">
            Filterable registry of binding legal requirements (shall, must, required) in force on the global As-Of date.
          </p>
        </div>

        <div className="text-right">
          <div className="text-xs font-mono text-[#5C5C66]">Obligations In Force on:</div>
          <div className="text-sm font-bold font-mono text-[#2B3A8C]">{asOfDate}</div>
        </div>
      </div>

      {/* Ledger Table */}
      <div className="bg-white border border-[#E4E2DC] rounded-lg shadow-xs overflow-hidden">
        <div className="p-4 border-b border-[#E4E2DC] flex items-center justify-between bg-[#FAF9F6]">
          <div className="text-xs font-semibold text-[#5C5C66] uppercase tracking-wider">
            Active Regulatory Obligations
          </div>
          <div className="flex items-center gap-2">
            <input
              type="text"
              placeholder="Search by parameter, tag or clause..."
              value={filterQuery}
              onChange={(e) => setFilterQuery(e.target.value)}
              className="px-3 py-1 text-xs bg-white border border-[#E4E2DC] rounded-md focus:outline-hidden w-64"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#F7F6F3] text-[#5C5C66] font-mono border-b border-[#E4E2DC]">
              <tr>
                <th className="py-2.5 px-4">Obligation Key</th>
                <th className="py-2.5 px-4">Modality</th>
                <th className="py-2.5 px-4">Applies To</th>
                <th className="py-2.5 px-4">Requirement Summary</th>
                <th className="py-2.5 px-4">Parameters</th>
                <th className="py-2.5 px-4">Citation &amp; Evidence</th>
                <th className="py-2.5 px-4">Status on As-Of</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E4E2DC]">
              {obligations.map((obl) => {
                const isRepealed = obl.repealedOn && asOfDate >= obl.repealedOn;
                const isEffective = asOfDate >= obl.effectiveFrom;
                const status = isRepealed ? "repealed" : isEffective ? "in_force" : "not_yet_effective";

                return (
                  <tr key={obl.id} className="hover:bg-[#FAF9F6]">
                    <td className="py-3 px-4 font-mono font-semibold text-[#1B1B1F]">
                      {obl.key}
                    </td>
                    <td className="py-3 px-4">
                      <span className="font-mono uppercase font-bold text-[#2B3A8C] bg-[#EEF2FF] px-1.5 py-0.5 rounded">
                        {obl.modality}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-[#3E3E47]">{obl.appliesTo}</td>
                    <td className="py-3 px-4 font-serif text-[#1B1B1F] max-w-xs">{obl.requirement}</td>
                    <td className="py-3 px-4">
                      <div className="flex flex-wrap gap-1">
                        {obl.parameters.map((p, idx) => (
                          <span
                            key={idx}
                            className="bg-[#F1EFEA] border border-[#CDC9C0] px-1.5 py-0.5 rounded text-[10px] font-mono"
                          >
                            {p.name}: {p.value}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <EvidenceChip
                        rbiRef={obl.rbiRef}
                        paraRef={obl.paraRef}
                        quotedSpan={obl.span}
                        verified={obl.verified}
                      />
                    </td>
                    <td className="py-3 px-4">
                      <StatusPill status={status} />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
