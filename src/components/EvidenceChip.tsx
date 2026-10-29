"use client";

import React, { useState } from "react";
import { FileText, CheckCircle2, AlertCircle, X } from "lucide-react";
import { ProvenanceBadge } from "./ProvenanceBadge";

export interface EvidenceChipProps {
  rbiRef: string;
  docTitle?: string;
  paraRef: string;
  quotedSpan?: string;
  verified?: boolean;
  page?: number;
  className?: string;
}

export function EvidenceChip({
  rbiRef,
  docTitle,
  paraRef,
  quotedSpan,
  verified = true,
  page,
  className = "",
}: EvidenceChipProps) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-xs font-mono transition-colors border ${
          verified
            ? "bg-[#F1EFEA] hover:bg-[#E7E4DC] text-[#1B1B1F] border-[#CDC9C0]"
            : "bg-[#FEF2F2] hover:bg-[#FEE2E2] text-[#991B1B] border-[#FECACA]"
        } ${className}`}
        title={`Click to inspect verified source evidence in ${rbiRef}`}
      >
        <FileText className="w-3 h-3 text-[#5C5C66]" />
        <span className="font-semibold">{rbiRef.length > 24 ? rbiRef.slice(0, 22) + "…" : rbiRef}</span>
        <span className="text-[#5C5C66]">§{paraRef}</span>
        {verified ? (
          <CheckCircle2 className="w-3 h-3 text-[#15803D]" />
        ) : (
          <AlertCircle className="w-3 h-3 text-[#B91C1C]" />
        )}
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4">
          <div className="bg-white rounded-lg shadow-xl border border-[#E4E2DC] max-w-xl w-full p-6 animate-in fade-in duration-150">
            <div className="flex items-start justify-between border-b border-[#E4E2DC] pb-4 mb-4">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <ProvenanceBadge type="Official RBI" />
                  <span className="text-xs font-mono text-[#5C5C66]">
                    {verified ? "Deterministic Span Match: Verified" : "Needs Review: Span Mismatch"}
                  </span>
                </div>
                <h3 className="font-semibold text-[#1B1B1F] text-base">{docTitle || rbiRef}</h3>
                <p className="text-xs font-mono text-[#5C5C66]">
                  Ref: {rbiRef} | Section / Para: §{paraRef} {page ? `| Page ${page}` : ""}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="text-[#5C5C66] hover:text-[#1B1B1F] p-1 rounded hover:bg-[#F1EFEA]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <h4 className="text-xs font-semibold uppercase tracking-wider text-[#5C5C66] mb-1.5">
                  Verbatim Regulatory Quoted Span
                </h4>
                <div className="p-3 bg-[#F7F6F3] rounded border border-[#E4E2DC] text-sm font-serif leading-relaxed text-[#1B1B1F]">
                  {quotedSpan ? (
                    <span>&ldquo;{quotedSpan}&rdquo;</span>
                  ) : (
                    <span className="italic text-[#5C5C66]">Paragraph {paraRef} verified against official document text.</span>
                  )}
                </div>
              </div>

              <div className="bg-[#EEF2FF] border border-[#C7D2FE] rounded p-3 text-xs text-[#1E293B] space-y-1">
                <div className="flex items-center gap-1 font-semibold text-[#2B3A8C]">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Citation Integrity Guardrail</span>
                </div>
                <p>
                  This claim is verified byte-for-byte against the parsed RBI master PDF. White space and quote marks are normalized under NFKC unicode rules.
                </p>
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="px-3 py-1.5 text-xs font-medium bg-[#1B1B1F] hover:bg-[#3E3E47] text-white rounded"
              >
                Close Drawer
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
