"use client";

import React from "react";
import { useApp } from "./AppContext";

export interface TimelineMilestone {
  date: string;
  label: string;
  badge?: string;
  description: string;
}

const DEFAULT_MILESTONES: TimelineMilestone[] = [
  {
    date: "2025-11-28",
    label: "2025 IRAC Directions Issued",
    badge: "v1 baseline",
    description: "RBI/2025-26/83 DOR.STR.REC.83./21.04.048/2025-26 governing commercial bank provisioning.",
  },
  {
    date: "2026-04-27",
    label: "2026 Final Directions Issued",
    badge: "v3 final",
    description: "RBI/DOR/2026-27/36 Repeals 2025 Directions w.e.f. 1 April 2027.",
  },
  {
    date: "2026-07-01",
    label: "Relief Repeal Effective Date",
    badge: "Branch A",
    description: "Repeal Directions (RBI/2026-27/76) take effect; IRAC updated.",
  },
  {
    date: "2027-04-01",
    label: "ECL Directions In Force",
    badge: "ECL Milestone",
    description: "2026 ECL Framework mandatory; 2025 Directions fully repealed.",
  },
];

export function TimelineStrip({ milestones = DEFAULT_MILESTONES }: { milestones?: TimelineMilestone[] }) {
  const { asOfDate, setAsOfDate } = useApp();

  return (
    <div className="w-full bg-white border border-[#E4E2DC] rounded-lg p-4 shadow-xs">
      <div className="flex items-center justify-between mb-3">
        <span className="text-xs font-semibold uppercase tracking-wider text-[#5C5C66]">
          Corpus Timeline & Transition Milestones
        </span>
        <span className="text-xs font-mono text-[#5C5C66]">
          Active As-Of: <span className="font-bold text-[#1B1B1F]">{asOfDate}</span>
        </span>
      </div>

      <div className="relative flex items-center justify-between border-t border-[#E4E2DC] pt-4">
        {milestones.map((m) => {
          const isPassed = asOfDate >= m.date;
          const isExact = asOfDate === m.date;

          return (
            <button
              key={m.date}
              type="button"
              onClick={() => setAsOfDate(m.date)}
              className="group flex flex-col items-center text-center max-w-[200px] cursor-pointer"
            >
              <div
                className={`w-3.5 h-3.5 rounded-full border-2 transition-transform group-hover:scale-125 mb-1.5 ${
                  isExact
                    ? "bg-[#2B3A8C] border-[#2B3A8C] ring-4 ring-[#EEF2FF]"
                    : isPassed
                    ? "bg-[#10B981] border-[#10B981]"
                    : "bg-white border-[#CDC9C0]"
                }`}
              />
              <span className="font-mono text-xs font-semibold text-[#1B1B1F] group-hover:text-[#2B3A8C]">
                {m.date}
              </span>
              <span className="text-xs text-[#5C5C66] line-clamp-1 mt-0.5">{m.label}</span>
              {m.badge && (
                <span className="mt-1 text-[10px] font-mono px-1.5 py-0.2 rounded bg-[#F1EFEA] text-[#3E3E47] border border-[#CDC9C0]">
                  {m.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}

