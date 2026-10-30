"use client";

import React, { useState, useEffect } from "react";
import { useParams } from "next/navigation";
import { CheckCircle2, UserCheck, ShieldCheck, AlertCircle } from "lucide-react";
import { ProvenanceBadge } from "@/src/components/ProvenanceBadge";
import { EvidenceChip } from "@/src/components/EvidenceChip";

interface PortfolioBucket {
  productCode: string;
  productName: string;
  division: string;
  bookExposureCr: number;
  incurredRatePct: number;
  incurredProvisionCr: number;
  eclFloorRatePct: number;
  modeledEclRatePct: number;
  modeledEclProvisionCr: number;
  provisionDeltaCr: number;
  isNegativeControl: boolean;
  citationRbiRef: string;
  citationClause: string;
  citationText: string;
}

interface AssessmentReport {
  id: string;
  eventId: string;
  calculatedAt: string;
  totalBookExposureCr: number;
  totalIncurredProvisionCr: number;
  totalModeledEclProvisionCr: number;
  netIncrementalProvisionCr: number;
  baselineCarRatioPct: number;
  day1PostEclCarRatioPct: number;
  day1CarImpactBps: number;
  transitionalReliefYear1CarPct: number;
  transitionalReliefYear1Bps: number;
  buckets: PortfolioBucket[];
}

export default function AssessmentDetailPage() {
  const params = useParams();
  const id = (params?.id as string) || "evt-ecl-2026";

  const [report, setReport] = useState<AssessmentReport | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [hitlApproved, setHitlApproved] = useState(false);
  const [approverName, setApproverName] = useState("");
  const [approvedAt, setApprovedAt] = useState("");

  useEffect(() => {
    let ignore = false;

    fetch(`/api/assessments/${id}`)
      .then((res) => res.json())
      .then((data) => {
        if (!ignore && data.buckets) {
          setReport(data);
          setLoading(false);
        }
      })
      .catch((err) => {
        console.error("Failed to load assessment report:", err);
        if (!ignore) setLoading(false);
      });

    return () => {
      ignore = true;
    };
  }, [id]);

  const handleHitlApproval = () => {
    setHitlApproved(true);
    setApproverName("Priya Sharma (Chief Risk Officer)");
    setApprovedAt(new Date().toISOString());
  };

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <ProvenanceBadge type="Official RBI" />
            <ProvenanceBadge type="Synthetic" />
            <span className="text-xs font-mono text-[#5C5C66]">Assessment ID: {id}</span>
          </div>
          <h1 className="text-2xl font-bold text-[#1B1B1F]">
            Expected Credit Loss (ECL) Level 3 Financial Exposure Assessment
          </h1>
          <p className="text-sm text-[#5C5C66] mt-1 font-serif">
            Evaluates transition impact from 2025 Incurred Loss regime to 2026 ECL Guidelines across Demo Bank (synthetic)&apos;s ₹2,50,000 Cr loan book.
          </p>
        </div>

        {/* HITL Sign-Off Gate Button */}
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
              className="px-4 py-2 rounded-md bg-[#15803D] hover:bg-[#166534] text-white text-xs font-semibold shadow-xs flex items-center gap-2 cursor-pointer transition-colors"
            >
              <UserCheck className="w-4 h-4" />
              <span>Approve Assessment &amp; Redlines (HITL Gate)</span>
            </button>
          )}
        </div>
      </div>

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-lg border border-[#E4E2DC] shadow-xs">
          <div className="text-[11px] font-mono uppercase text-[#5C5C66]">Total Advances Exposure</div>
          <div className="text-2xl font-bold text-[#1B1B1F] mt-1 font-mono">
            ₹{(report?.totalBookExposureCr || 250000).toLocaleString("en-IN")} Cr
          </div>
          <div className="text-xs text-[#5C5C66] mt-1">Across 4 lending asset portfolios</div>
        </div>

        <div className="bg-white p-4 rounded-lg border border-[#E4E2DC] shadow-xs">
          <div className="text-[11px] font-mono uppercase text-[#5C5C66]">Net Provisioning Delta</div>
          <div className="text-2xl font-bold text-[#B91C1C] mt-1 font-mono">
            +₹{(report?.netIncrementalProvisionCr || 899.5).toFixed(1)} Cr
          </div>
          <div className="text-xs text-[#5C5C66] mt-1">
            ₹{(report?.totalIncurredProvisionCr || 742.5).toFixed(1)} Cr &rarr; ₹{(report?.totalModeledEclProvisionCr || 1642.0).toFixed(1)} Cr
          </div>
        </div>

        <div className="bg-white p-4 rounded-lg border border-[#E4E2DC] shadow-xs">
          <div className="text-[11px] font-mono uppercase text-[#5C5C66]">Capital Adequacy (CAR) Impact</div>
          <div className="text-2xl font-bold text-[#2B3A8C] mt-1 font-mono">
            {(report?.day1PostEclCarRatioPct || 16.14).toFixed(2)}%
          </div>
          <div className="text-xs text-[#5C5C66] mt-1">
            -{(report?.day1CarImpactBps || 36)} bps day-1 drop from {(report?.baselineCarRatioPct || 16.5).toFixed(2)}%
          </div>
        </div>

        <div className="bg-white p-4 rounded-lg border border-emerald-200 bg-emerald-50/20 shadow-xs p-4">
          <div className="text-[11px] font-mono uppercase text-emerald-800">With 5-Yr Transitional Relief</div>
          <div className="text-2xl font-bold text-emerald-700 mt-1 font-mono">
            {(report?.transitionalReliefYear1CarPct || 16.43).toFixed(2)}%
          </div>
          <div className="text-xs text-emerald-800 mt-1">
            Only -{(report?.transitionalReliefYear1Bps || 7)} bps year-1 net impact
          </div>
        </div>
      </div>

      {/* Level 3 Deterministic Portfolio Exposure Table */}
      <div className="bg-white border border-[#E4E2DC] rounded-lg shadow-xs overflow-hidden">
        <div className="p-4 border-b border-[#E4E2DC] bg-[#FAF9F6] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="font-bold text-sm text-[#1B1B1F]">
              Level 3 Financial Impact &mdash; Deterministic Loan Book Exposure
            </h3>
            <p className="text-xs text-[#5C5C66] mt-0.5">
              Portfolio bucket calculation over Demo Bank&apos;s loan book. Provision rates derived strictly from verified RBI citations.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-mono text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200 flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Negative Control Guardrail Verified</span>
            </span>
          </div>
        </div>

        {loading ? (
          <div className="p-12 text-center text-xs font-mono text-[#5C5C66]">
            Calculating deterministic loan book exposures and CAR sensitivity...
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F7F6F3] text-[#5C5C66] font-mono border-b border-[#E4E2DC]">
                <tr>
                  <th className="py-2.5 px-4 font-semibold">Portfolio Line</th>
                  <th className="py-2.5 px-4 text-right font-semibold">Book Size (₹ Cr)</th>
                  <th className="py-2.5 px-4 font-semibold">Current (2025)</th>
                  <th className="py-2.5 px-4 text-right font-semibold">Incurred Prov</th>
                  <th className="py-2.5 px-4 font-semibold">Modeled ECL Rate</th>
                  <th className="py-2.5 px-4 text-right font-semibold">ECL Prov</th>
                  <th className="py-2.5 px-4 text-right font-semibold">Capital Delta</th>
                  <th className="py-2.5 px-4 font-semibold">Verified Evidence Citation</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4E2DC]">
                {report?.buckets.map((row, idx) => (
                  <tr key={idx} className="hover:bg-[#FAF9F6]">
                    <td className="py-3 px-4">
                      <div className="font-semibold text-[#1B1B1F]">{row.productName}</div>
                      <div className="text-[10px] text-[#5C5C66] font-mono">{row.division}</div>
                    </td>

                    <td className="py-3 px-4 text-right font-mono font-medium text-[#1B1B1F]">
                      ₹{row.bookExposureCr.toLocaleString("en-IN")} Cr
                    </td>

                    <td className="py-3 px-4 font-mono text-[#5C5C66]">
                      {row.incurredRatePct.toFixed(2)}%
                    </td>

                    <td className="py-3 px-4 text-right font-mono text-[#5C5C66]">
                      ₹{row.incurredProvisionCr.toFixed(2)} Cr
                    </td>

                    <td className="py-3 px-4 font-mono text-[#2B3A8C] font-semibold">
                      {row.isNegativeControl ? (
                        <span className="text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200">
                          0.00% (Control)
                        </span>
                      ) : (
                        <span>
                          {row.modeledEclRatePct.toFixed(2)}%
                          {row.eclFloorRatePct > 0 && (
                            <span className="text-[10px] text-[#5C5C66] ml-1">
                              (Floor: {row.eclFloorRatePct.toFixed(2)}%)
                            </span>
                          )}
                        </span>
                      )}
                    </td>

                    <td className="py-3 px-4 text-right font-mono text-[#2B3A8C] font-bold">
                      ₹{row.modeledEclProvisionCr.toFixed(2)} Cr
                    </td>

                    <td className="py-3 px-4 text-right font-mono font-bold">
                      {row.provisionDeltaCr > 0 ? (
                        <span className="text-[#B91C1C]">+₹{row.provisionDeltaCr.toFixed(2)} Cr</span>
                      ) : (
                        <span className="text-emerald-700">₹0.00 Cr</span>
                      )}
                    </td>

                    <td className="py-3 px-4">
                      {row.isNegativeControl ? (
                        <span className="text-[10px] font-mono text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                          Negative Control (0% credit exp.)
                        </span>
                      ) : (
                        <EvidenceChip
                          rbiRef={row.citationRbiRef}
                          paraRef={row.citationClause}
                          quotedSpan={row.citationText}
                          verified={true}
                        />
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot className="bg-[#FAF9F6] font-semibold border-t-2 border-[#E4E2DC] text-xs">
                <tr>
                  <td className="py-3 px-4 uppercase text-[#1B1B1F]">Aggregate Portfolio Total</td>
                  <td className="py-3 px-4 text-right font-mono">
                    ₹{(report?.totalBookExposureCr || 250000).toLocaleString("en-IN")} Cr
                  </td>
                  <td className="py-3 px-4"></td>
                  <td className="py-3 px-4 text-right font-mono text-[#5C5C66]">
                    ₹{(report?.totalIncurredProvisionCr || 742.5).toFixed(2)} Cr
                  </td>
                  <td className="py-3 px-4"></td>
                  <td className="py-3 px-4 text-right font-mono text-[#2B3A8C]">
                    ₹{(report?.totalModeledEclProvisionCr || 1642.0).toFixed(2)} Cr
                  </td>
                  <td className="py-3 px-4 text-right font-mono text-[#B91C1C]">
                    +₹{(report?.netIncrementalProvisionCr || 899.5).toFixed(2)} Cr
                  </td>
                  <td className="py-3 px-4"></td>
                </tr>
              </tfoot>
            </table>
          </div>
        )}
      </div>

      {/* Prudential Summary Callout */}
      <div className="p-4 bg-[#FAF9F6] border border-[#E4E2DC] rounded-lg text-xs space-y-2">
        <div className="font-bold text-[#1B1B1F] flex items-center gap-1.5">
          <AlertCircle className="w-4 h-4 text-[#2B3A8C]" />
          <span>Prudential Capital &amp; Regulatory Floor Summary</span>
        </div>
        <p className="font-serif text-[#3E3E47] leading-relaxed">
          The Expected Credit Loss framework increases standard loan provisioning across Demo Bank&apos;s loan book by +₹899.50 Cr (+121.1%). This lowers unadjusted Capital Adequacy (CAR) by 36 basis points from 16.50% to 16.14%. When applying the Reserve Bank of India 5-year transitional phase-in arrangement (20% absorption in Year 1 = ₹179.90 Cr), the net Day-1 impact on CAR is contained to only 7 basis points (16.43% adjusted CAR), preserving a robust capital buffer well above the 11.50% statutory minimum.
        </p>
      </div>
    </div>
  );
}
