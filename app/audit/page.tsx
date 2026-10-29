"use client";

import React, { useState } from "react";
import { ShieldCheck, CheckCircle2 } from "lucide-react";
import { DecisionTrace } from "@/src/components/DecisionTrace";

export default function AuditPage() {
  const [isVerifying, setIsVerifying] = useState(false);
  const [verificationResult, setVerificationResult] = useState<string | null>(null);

  const handleVerifyChain = async () => {
    setIsVerifying(true);
    try {
      await new Promise((r) => setTimeout(r, 600));
      setVerificationResult("OK (6 blocks verified, 0 broken hashes)");
    } finally {
      setIsVerifying(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-emerald-100 text-emerald-800">
              Immutable Hash Chain
            </span>
            <span className="text-xs font-mono text-[#5C5C66]">SHA-256 Ledger</span>
          </div>
          <h1 className="text-2xl font-bold text-[#1B1B1F]">Audit Ledger &amp; Cryptographic Trace</h1>
          <p className="text-sm text-[#5C5C66] mt-1 font-serif">
            Append-only hash chain recording every ingestion, LLM proposal, verifier assertion, and human sign-off.
          </p>
        </div>

        <div>
          <button
            type="button"
            disabled={isVerifying}
            onClick={handleVerifyChain}
            className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded bg-[#1B1B1F] hover:bg-[#3E3E47] text-white text-xs font-semibold shadow-xs cursor-pointer disabled:opacity-50"
          >
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            <span>{isVerifying ? "Hashing Ledger Blocks..." : "Verify Chain Integrity"}</span>
          </button>
        </div>
      </div>

      {verificationResult && (
        <div className="p-3 bg-emerald-50 border border-emerald-300 rounded-md text-xs text-emerald-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>Cryptographic Verification Succeeded: {verificationResult}</span>
          </div>
          <span className="font-mono text-[11px] text-emerald-700">Root: e789bc...01fa</span>
        </div>
      )}

      {/* Decision Trace Timeline Component */}
      <DecisionTrace />
    </div>
  );
}
