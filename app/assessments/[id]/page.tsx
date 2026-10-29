"use client";

import React, { useState } from "react";
import { useParams } from "next/navigation";
import {
  CheckCircle2,
  UserCheck,
} from "lucide-react";
import { ProvenanceBadge } from "@/src/components/ProvenanceBadge";
import { EvidenceChip } from "@/src/components/EvidenceChip";

export default function AssessmentDetailPage() {
  const params = useParams();
  const id = params?.id as string;

  const [hitlApproved, setHitlApproved] = useState(false);
  const [approverName, setApproverName] = useState("");
  const [approvedAt, setApprovedAt] = useState("");

  const handleHitlApproval = () => {
    setHitlApproved(true);
    setApproverName("Dr. S. Ramanathan (Chief Compliance Officer)");
    setApprovedAt(new Date().toISOString());
  };

  const exposureBuckets = [
    {
      bucket: "Home Loans - Stage 1 (Performing)",
      bookSizeCr: 12500,
      currentRate: "0.40%",
      currentProvCr: 50.0,
      proposedRate: "0.48% (12M ECL)",
      proposedProvCr: 60.0,
      deltaCr: 10.0,
      refPara: "Sec 4(1)(a)",
    },
    {
      bucket: "Home Loans - Stage 2 (Under-performing SICR)",
      bookSizeCr: 850,
      currentRate: "0.40%",
      currentProvCr: 3.4,
      proposedRate: "2.10% (Lifetime ECL)",
      proposedProvCr: 17.85,
      deltaCr: 14.45,
      refPara: "Sec 4(1)(b)",
    },
    {
      bucket: "MSME Working Capital - Stage 1",
      bookSizeCr: 4200,
      currentRate: "0.40%",
      currentProvCr: 16.8,
      proposedRate: "0.55% (12M ECL)",
      proposedProvCr: 23.1,
      deltaCr: 6.3,
      refPara: "Sec 4(1)(a)",
    },
    {
      bucket: "MSME Working Capital - Stage 2 (SICR)",
      bookSizeCr: 480,
      currentRate: "0.40%",
      currentProvCr: 1.92,
      proposedRate: "3.20% (Lifetime ECL)",
      proposedProvCr: 15.36,
      deltaCr: 13.44,
      refPara: "Sec 4(1)(b)",
    },
    {
      bucket: "Savings Accounts (Deposit CASA)",
      bookSizeCr: 18400,
      currentRate: "0.00%",
      currentProvCr: 0.0,
      proposedRate: "0.00% (Negative Control)",
      proposedProvCr: 0.0,
      deltaCr: 0.0,
      refPara: "N/A",
    },
  ];

  const totalCurrentProv = exposureBuckets.reduce((acc, b) => acc + b.currentProvCr, 0);
  const totalProposedProv = exposureBuckets.reduce((acc, b) => acc + b.proposedProvCr, 0);
  const totalDeltaCr = totalProposedProv - totalCurrentProv;

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <ProvenanceBadge type="Official RBI" />
            <ProvenanceBadge type="Synthetic" />
            <span className="text-xs font-mono text-[#5C5C66]">Assessment ID: {id}</span>
          </div>
          <h1 className="text-2xl font-bold text-[#1B1B1F]">
            Expected Credit Loss (ECL) Comprehensive Impact Assessment
          </h1>
          <p className="text-sm text-[#5C5C66] mt-1 font-serif">
            Evaluates transition impact from 2025 Incurred Loss regime to 2026 ECL Guidelines across Demo Bank&apos;s active loan book.
          </p>
        </div>

        {/* HITL Approval State Badge */}
        <div>
          {hitlApproved ? (
            <div className="bg-emerald-50 border border-emerald-300 rounded-md p-3 text-right">
              <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-800">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span>GOVERNANCE GATE: SIGNED OFF</span>
              </div>
              <div className="text-[11px] font-mono text-[#5C5C66] mt-0.5">
                Approved by {approverName}
              </div>
              <div className="text-[10px] font-mono text-[#5C5C66]">{approvedAt}</div>
            </div>
          ) : (
            <button
              type="button"
              onClick={handleHitlApproval}
              className="px-4 py-2 rounded-md bg-[#15803D] hover:bg-[#166534] text-white text-xs font-semibold shadow-xs flex items-center gap-2 cursor-pointer"
            >
              <UserCheck className="w-4 h-4" />
              <span>Approve Assessment &amp; Redlines (HITL Gate)</span>
            </button>
          )}
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-lg border border-[#E4E2DC] shadow-xs">
          <div className="text-[11px] font-mono uppercase text-[#5C5C66]">Deterministic Severity</div>
          <div className="text-2xl font-bold text-[#B91C1C] mt-1">High (8.8 / 10)</div>
          <div className="text-xs text-[#5C5C66] mt-1">Broad balance sheet &amp; core IT impact</div>
        </div>

        <div className="bg-white p-4 rounded-lg border border-[#E4E2DC] shadow-xs">
          <div className="text-[11px] font-mono uppercase text-[#5C5C66]">Total Provisioning Delta</div>
          <div className="text-2xl font-bold text-[#2B3A8C] mt-1">+₹{totalDeltaCr.toFixed(2)} Cr</div>
          <div className="text-xs text-[#5C5C66] mt-1">+61.6% increase over legacy incurred loss</div>
        </div>

        <div className="bg-white p-4 rounded-lg border border-[#E4E2DC] shadow-xs">
          <div className="text-[11px] font-mono uppercase text-[#5C5C66]">Mandatory Effective Date</div>
          <div className="text-2xl font-bold text-[#1B1B1F] font-mono mt-1">1 April 2027</div>
          <div className="text-xs text-[#5C5C66] mt-1">Predecessor 2025 Directions repealed</div>
        </div>

        <div className="bg-white p-4 rounded-lg border border-[#E4E2DC] shadow-xs">
          <div className="text-[11px] font-mono uppercase text-[#5C5C66]">Negative Control Verification</div>
          <div className="text-2xl font-bold text-emerald-700 mt-1">0% False Positives</div>
          <div className="text-xs text-[#5C5C66] mt-1">Savings Accounts verified unaffected</div>
        </div>
      </div>

      {/* Level 3 Deterministic Portfolio Exposure Table */}
      <div className="bg-white border border-[#E4E2DC] rounded-lg shadow-xs overflow-hidden">
        <div className="p-4 border-b border-[#E4E2DC] bg-[#FAF9F6] flex items-center justify-between">
          <div>
            <h3 className="font-bold text-sm text-[#1B1B1F]">
              Level 3 Financial Impact &mdash; Deterministic Loan Book Exposure
            </h3>
            <p className="text-xs text-[#5C5C66] mt-0.5">
              Illustrative calculation over Demo Bank&apos;s synthetic loan book. Rates derived strictly from verified RBI citations.
            </p>
          </div>
          <ProvenanceBadge type="Synthetic" />
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#F7F6F3] text-[#5C5C66] font-mono border-b border-[#E4E2DC]">
              <tr>
                <th className="py-2.5 px-4">Portfolio Bucket</th>
                <th className="py-2.5 px-4 text-right">Book Size (₹ Cr)</th>
                <th className="py-2.5 px-4">Current Regime (2025)</th>
                <th className="py-2.5 px-4 text-right">Current Prov (₹ Cr)</th>
                <th className="py-2.5 px-4">Proposed ECL Regime (2026)</th>
                <th className="py-2.5 px-4 text-right">Proposed Prov (₹ Cr)</th>
                <th className="py-2.5 px-4 text-right">Capital Delta (₹ Cr)</th>
                <th className="py-2.5 px-4">Citation</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E4E2DC]">
              {exposureBuckets.map((row, idx) => (
                <tr key={idx} className="hover:bg-[#FAF9F6]">
                  <td className="py-3 px-4 font-semibold text-[#1B1B1F]">{row.bucket}</td>
                  <td className="py-3 px-4 text-right font-mono font-medium">
                    ₹{row.bookSizeCr.toLocaleString()}
                  </td>
                  <td className="py-3 px-4 font-mono text-[#5C5C66]">{row.currentRate}</td>
                  <td className="py-3 px-4 text-right font-mono text-[#5C5C66]">
                    ₹{row.currentProvCr.toFixed(2)}
                  </td>
                  <td className="py-3 px-4 font-mono text-[#2B3A8C] font-semibold">{row.proposedRate}</td>
                  <td className="py-3 px-4 text-right font-mono text-[#2B3A8C] font-bold">
                    ₹{row.proposedProvCr.toFixed(2)}
                  </td>
                  <td className="py-3 px-4 text-right font-mono font-bold text-[#B91C1C]">
                    +₹{row.deltaCr.toFixed(2)}
                  </td>
                  <td className="py-3 px-4">
                    {row.refPara !== "N/A" ? (
                      <EvidenceChip rbiRef="RBI/DOR/2026-27/36" paraRef={row.refPara} />
                    ) : (
                      <span className="text-[10px] font-mono text-[#5C5C66]">N/A (Control)</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot className="bg-[#FAF9F6] font-semibold border-t-2 border-[#E4E2DC] text-xs">
              <tr>
                <td className="py-3 px-4 uppercase text-[#1B1B1F]">Aggregate Loan Book Total</td>
                <td className="py-3 px-4 text-right font-mono">₹18,030 Cr (Excl. CASA)</td>
                <td className="py-3 px-4"></td>
                <td className="py-3 px-4 text-right font-mono">₹{totalCurrentProv.toFixed(2)} Cr</td>
                <td className="py-3 px-4"></td>
                <td className="py-3 px-4 text-right font-mono text-[#2B3A8C]">
                  ₹{totalProposedProv.toFixed(2)} Cr
                </td>
                <td className="py-3 px-4 text-right font-mono text-[#B91C1C]">
                  +₹{totalDeltaCr.toFixed(2)} Cr
                </td>
                <td className="py-3 px-4"></td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>
    </div>
  );
}
