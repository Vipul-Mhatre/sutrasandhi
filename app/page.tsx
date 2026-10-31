"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2 } from "lucide-react";
import { useApp } from "@/src/components/AppContext";
import { ProvenanceBadge } from "@/src/components/ProvenanceBadge";
import { StatusPill } from "@/src/components/StatusPill";
import { TimelineStrip } from "@/src/components/TimelineStrip";

export default function RadarPage() {
  const { asOfDate } = useApp();

  return (
    <div className="space-y-6">
      {/* Page Title & Vision */}
      <div className="flex items-start justify-between">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <ProvenanceBadge type="Official RBI" />
            <ProvenanceBadge type="Synthetic" />
          </div>
          <h1 className="text-2xl font-bold text-[#1B1B1F]">Regulatory Radar & Horizon</h1>
          <p className="text-sm text-[#5C5C66] mt-1 font-serif">
            Every circular points to another circular. Sutrasandhi resolves the chain, so you act on the rule that is actually in force.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Link
            href="/monitor"
            className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-xs"
          >
            <span>Monitor & Explore</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
          <Link
            href="/admin/pipeline"
            className="inline-flex items-center gap-2 px-3 py-1.5 rounded bg-[#2B3A8C] hover:bg-[#1E295F] text-white text-xs font-semibold shadow-xs"
          >
            <span>Admin Control Plane</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>

      {/* Timeline Strip */}
      <TimelineStrip />

      {/* Featured Regulatory Change Event Card */}
      <div className="bg-white border border-[#E4E2DC] rounded-lg p-6 shadow-xs">
        <div className="flex items-start justify-between mb-4">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="text-xs font-mono px-2 py-0.5 rounded bg-[#EEF2FF] text-[#2B3A8C] font-bold">
                RBI/DOR/2026-27/36
              </span>
              <StatusPill status={asOfDate >= "2027-04-01" ? "in_force" : "not_yet_effective"} />
              <span className="text-xs font-mono text-[#5C5C66]">DOR.STR.REC.20/21.04.048/2026-27</span>
            </div>
            <h2 className="text-lg font-bold text-[#1B1B1F]">
              Reserve Bank of India (Commercial Banks – Asset Classification, Provisioning and Income Recognition) Directions, 2026
            </h2>
            <p className="text-xs text-[#5C5C66] mt-1">
              Issued: 27 April 2026 | Effective: 1 April 2027 | Pillar: Commercial Bank Lending & ECL Framework
            </p>
          </div>

          <div className="text-right shrink-0">
            <div className="text-2xl font-extrabold font-mono text-[#2B3A8C]">
              {asOfDate >= "2027-04-01" ? "IN FORCE" : "153 DAYS"}
            </div>
            <div className="text-[11px] text-[#5C5C66]">
              {asOfDate >= "2027-04-01" ? "Active regime" : "Until Effective Date (1 April 2027)"}
            </div>
          </div>
        </div>

        {/* Change Highlights */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-4 border-t border-[#E4E2DC]">
          <div className="p-3 bg-[#FAF9F6] rounded border border-[#E4E2DC]">
            <div className="text-xs font-semibold text-[#5C5C66] uppercase tracking-wider mb-1">
              Multi-Hop Lineage
            </div>
            <div className="text-sm font-semibold text-[#1B1B1F]">Repeals 2025 Directions</div>
            <p className="text-xs text-[#5C5C66] mt-1">
              Repeals DOR.STR.REC.83./21.04.048/2025-26 with explicit savings clause for prior actions.
            </p>
          </div>

          <div className="p-3 bg-[#FAF9F6] rounded border border-[#E4E2DC]">
            <div className="text-xs font-semibold text-[#5C5C66] uppercase tracking-wider mb-1">
              Demo Bank Affected Products
            </div>
            <div className="text-sm font-semibold text-[#1B1B1F]">4 Active Lending Lines</div>
            <p className="text-xs text-[#5C5C66] mt-1">
              Home Loans, MSME, Personal Loans, Treasury. Savings Account negative control unaffected.
            </p>
          </div>

          <div className="p-3 bg-[#FAF9F6] rounded border border-[#E4E2DC]">
            <div className="text-xs font-semibold text-[#5C5C66] uppercase tracking-wider mb-1">
              Level 3 Financial Impact
            </div>
            <div className="text-sm font-semibold text-[#1B1B1F]">+₹899.5 Cr Capital Delta</div>
            <p className="text-xs text-[#5C5C66] mt-1">
              -36 bps unadjusted CAR impact (-7 bps with RBI 5-year transitional phase-in).
            </p>
          </div>
        </div>

        {/* Action Link Footer */}
        <div className="mt-6 flex items-center justify-between pt-4 border-t border-[#E4E2DC]">
          <div className="flex items-center gap-2 text-xs text-[#5C5C66]">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            <span>Pre-pipeline SQLite Snapshot taken: <code className="font-mono text-[#1B1B1F]">pre_run_snap_01</code></span>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/lineage"
              className="text-xs font-semibold text-[#2B3A8C] hover:underline flex items-center gap-1"
            >
              <span>Explore Multi-Hop Lineage</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
            <Link
              href="/assessments/evt-ecl-2026"
              className="px-3 py-1.5 rounded bg-[#1B1B1F] hover:bg-[#3E3E47] text-white text-xs font-semibold"
            >
              View Full Assessment
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
