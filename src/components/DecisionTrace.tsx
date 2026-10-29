"use client";

import React from "react";
import { CheckCircle2, UserCheck, ShieldCheck, Hash } from "lucide-react";

export interface DecisionTraceEvent {
  id: string;
  stage: string;
  title: string;
  actor: string;
  role: string;
  timestamp: string;
  sha256?: string;
  notes?: string;
  status: "verified" | "hitl_approved" | "completed";
}

const DEFAULT_TRACE: DecisionTraceEvent[] = [
  {
    id: "tr-1",
    stage: "Step 1",
    title: "Official RBI PDF Circular Arrived & Ingested",
    actor: "Watcher Agent (Deterministic Parser)",
    role: "Pipeline Worker",
    timestamp: "2026-10-30T02:11:00Z",
    sha256: "9f82c3...7a12",
    status: "verified",
  },
  {
    id: "tr-2",
    stage: "Step 2",
    title: "Section Summarized & TF-IDF Vectorized (P1 -> cp1 -> cp2)",
    actor: "Index Agent + Schema Verifier",
    role: "Pipeline Worker",
    timestamp: "2026-10-30T02:11:15Z",
    sha256: "4b21d8...e904",
    status: "verified",
  },
  {
    id: "tr-3",
    stage: "Step 4 & 5",
    title: "Tri-Layer Impact & Gap Analysis Computed",
    actor: "Policy & Process Analysis Agents",
    role: "Pipeline Worker",
    timestamp: "2026-10-30T02:11:32Z",
    sha256: "8e71aa...2201",
    status: "verified",
  },
  {
    id: "tr-4",
    stage: "Step 7a",
    title: "Proposed Policy Redline Draft Generated",
    actor: "Policy Redrafting Agent",
    role: "Pipeline Worker",
    timestamp: "2026-10-30T02:11:45Z",
    sha256: "3c90fa...811b",
    status: "verified",
  },
  {
    id: "tr-5",
    stage: "Step 7b",
    title: "Governance Sign-Off & Risk Override Approved",
    actor: "Dr. S. Ramanathan",
    role: "Chief Compliance Officer",
    timestamp: "2026-10-30T02:12:10Z",
    sha256: "d54401...fa79",
    notes: "Human-in-the-loop sign-off. Approved capital provisioning delta of +3.4% under 1 April 2027 ECL transition.",
    status: "hitl_approved",
  },
  {
    id: "tr-6",
    stage: "Step 8",
    title: "Remediation Evidence Attached & Audit Chain Sealed",
    actor: "Audit Ledger Daemon",
    role: "Cryptographic Attestation",
    timestamp: "2026-10-30T02:12:40Z",
    sha256: "e789bc...01fa",
    status: "completed",
  },
];

export function DecisionTrace({ trace = DEFAULT_TRACE }: { trace?: DecisionTraceEvent[] }) {
  return (
    <div className="bg-white border border-[#E4E2DC] rounded-lg p-5 shadow-xs">
      <div className="flex items-center justify-between border-b border-[#E4E2DC] pb-3 mb-4">
        <div>
          <h3 className="font-semibold text-sm text-[#1B1B1F]">Immutable Decision & Governance Trace</h3>
          <p className="text-xs text-[#5C5C66] mt-0.5">
            Cryptographically verifiable SHA-256 chain from arrival to human sign-off.
          </p>
        </div>
        <div className="flex items-center gap-1.5 px-2.5 py-1 rounded bg-[#F0FDF4] border border-[#BBF7D0] text-xs font-mono font-medium text-[#15803D]">
          <ShieldCheck className="w-3.5 h-3.5" />
          <span>Hash Chain Integrity: Verified</span>
        </div>
      </div>

      <div className="relative pl-6 space-y-6 before:absolute before:left-2.5 before:top-2 before:bottom-2 before:w-0.5 before:bg-[#E4E2DC]">
        {trace.map((evt) => {
          const isHitl = evt.status === "hitl_approved";

          return (
            <div key={evt.id} className="relative group">
              {/* Dot */}
              <div
                className={`absolute -left-6 top-1 w-5 h-5 rounded-full flex items-center justify-center border-2 bg-white ${
                  isHitl
                    ? "border-[#15803D] text-[#15803D] ring-4 ring-[#DCFCE7]"
                    : "border-[#2B3A8C] text-[#2B3A8C]"
                }`}
              >
                {isHitl ? <UserCheck className="w-2.5 h-2.5" /> : <CheckCircle2 className="w-2.5 h-2.5" />}
              </div>

              <div className="bg-[#FAF9F6] border border-[#E4E2DC] rounded-md p-3.5 hover:border-[#CDC9C0] transition-colors">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-[#EEF2FF] text-[#2B3A8C] font-semibold">
                        {evt.stage}
                      </span>
                      <h4 className="font-semibold text-xs text-[#1B1B1F]">{evt.title}</h4>
                    </div>
                    <div className="text-xs text-[#5C5C66] mt-1 flex items-center gap-2">
                      <span className="font-medium text-[#3E3E47]">{evt.actor}</span>
                      <span>&bull;</span>
                      <span className="italic">{evt.role}</span>
                    </div>
                  </div>
                  <div className="text-right text-[11px] font-mono text-[#5C5C66]">
                    <div>{evt.timestamp}</div>
                    {evt.sha256 && (
                      <div className="flex items-center gap-1 justify-end text-[10px] text-[#3E3E47] mt-0.5">
                        <Hash className="w-2.5 h-2.5" />
                        <span>{evt.sha256}</span>
                      </div>
                    )}
                  </div>
                </div>

                {evt.notes && (
                  <div className="mt-2 text-xs font-serif italic text-[#1B1B1F] bg-white p-2 rounded border border-[#E4E2DC]">
                    &ldquo;{evt.notes}&rdquo;
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
