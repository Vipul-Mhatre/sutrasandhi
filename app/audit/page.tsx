"use client";

import React, { useState, useEffect } from "react";
import { ShieldCheck, CheckCircle2, AlertTriangle, Hash, Clock, User, ArrowDown } from "lucide-react";

interface AuditEntry {
  id: number;
  actorName: string;
  actorRole: string;
  action: string;
  entityType: string;
  entityId: string;
  details: Record<string, any>;
  timestamp: string;
  prevHash: string;
  hash: string;
}

export default function AuditPage() {
  const [entries, setEntries] = useState<AuditEntry[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [isVerifying, setIsVerifying] = useState<boolean>(false);
  const [verificationResult, setVerificationResult] = useState<{
    ok: boolean;
    totalRecords: number;
    message: string;
  } | null>(null);

  const fetchEntries = () => {
    fetch("/api/audit")
      .then((res) => res.json())
      .then((data) => {
        setEntries(data.entries || []);
        if (data.verification) {
          setVerificationResult(data.verification);
        }
        setLoading(false);
      })
      .catch((err) => {
        console.error("Failed to fetch audit log:", err);
        setLoading(false);
      });
  };

  useEffect(() => {
    fetchEntries();
  }, []);

  const handleVerifyChain = async () => {
    setIsVerifying(true);
    try {
      const res = await fetch("/api/audit/verify", { method: "POST" });
      const data = await res.json();
      setVerificationResult(data);
    } catch (err) {
      console.error("Verification failed:", err);
    } finally {
      setIsVerifying(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 border border-emerald-300">
              Immutable Hash Chain
            </span>
            <span className="text-xs font-mono text-[#5C5C66]">SHA-256 Ledger (Append-Only)</span>
          </div>
          <h1 className="text-2xl font-bold text-[#1B1B1F]">Audit Ledger &amp; Cryptographic Trace</h1>
          <p className="text-sm text-[#5C5C66] mt-1 font-serif">
            Append-only hash chain protected by SQLite triggers preventing UPDATE and DELETE. Records every ingestion, LLM proposal, verifier assertion, and human sign-off.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={isVerifying}
            onClick={handleVerifyChain}
            className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded bg-[#1B1B1F] hover:bg-[#3E3E47] text-white text-xs font-semibold shadow-xs cursor-pointer disabled:opacity-50 transition-colors"
          >
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            <span>{isVerifying ? "Verifying Hash Blocks..." : "Verify Chain Integrity"}</span>
          </button>
        </div>
      </div>

      {/* Verification Result Banner */}
      {verificationResult && (
        <div
          className={`p-3.5 rounded-lg border text-xs flex items-center justify-between shadow-2xs ${
            verificationResult.ok
              ? "bg-emerald-50 border-emerald-300 text-emerald-900"
              : "bg-red-50 border-red-300 text-red-900"
          }`}
        >
          <div className="flex items-center gap-2">
            {verificationResult.ok ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            ) : (
              <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
            )}
            <div>
              <span className="font-bold">Cryptographic Integrity Status: </span>
              <span>{verificationResult.message}</span>
            </div>
          </div>
          <div className="font-mono text-[11px] font-semibold">
            {verificationResult.totalRecords} blocks verified
          </div>
        </div>
      )}

      {/* Audit Log Entries List */}
      <div className="bg-white border border-[#E4E2DC] rounded-lg shadow-xs overflow-hidden">
        <div className="p-4 bg-[#FAF9F6] border-b border-[#E4E2DC] flex items-center justify-between">
          <div className="text-xs font-mono uppercase font-semibold text-[#5C5C66]">
            Cryptographic Block Sequence (Latest First)
          </div>
          <div className="text-xs font-mono text-[#5C5C66]">
            Total Entries: <strong className="text-[#1B1B1F]">{entries.length}</strong>
          </div>
        </div>

        {loading ? (
          <div className="p-12 text-center text-xs font-mono text-[#5C5C66]">
            Loading immutable audit chain...
          </div>
        ) : entries.length === 0 ? (
          <div className="p-12 text-center text-xs font-mono text-[#5C5C66]">
            No audit records recorded yet.
          </div>
        ) : (
          <div className="divide-y divide-[#E4E2DC]">
            {entries.map((entry, idx) => (
              <div key={entry.id} className="p-4 hover:bg-[#FAF9F6]/50 transition-colors space-y-2.5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono font-bold text-xs bg-[#EEF2FF] text-[#2B3A8C] border border-[#C7D2FE] px-2 py-0.5 rounded">
                      Block #{entry.id}
                    </span>
                    <span className="font-mono text-xs font-bold text-[#1B1B1F]">
                      {entry.action}
                    </span>
                    <span className="text-[10px] font-mono uppercase px-1.5 py-0.5 rounded bg-[#FAF9F6] border border-[#E4E2DC] text-[#5C5C66]">
                      {entry.entityType}:{entry.entityId}
                    </span>
                  </div>

                  <div className="flex items-center gap-3 text-xs text-[#5C5C66] font-mono">
                    <span className="flex items-center gap-1">
                      <User className="w-3 h-3 text-[#5C5C66]" />
                      <strong className="text-[#1B1B1F]">{entry.actorName}</strong> ({entry.actorRole})
                    </span>
                    <span className="flex items-center gap-1">
                      <Clock className="w-3 h-3 text-[#5C5C66]" />
                      <span>{entry.timestamp}</span>
                    </span>
                  </div>
                </div>

                {/* Details Payload */}
                <div className="p-2.5 bg-[#FAFAF8] border border-[#E4E2DC] rounded font-mono text-[11px] text-[#3E3E47] overflow-x-auto">
                  <pre>{JSON.stringify(entry.details, null, 2)}</pre>
                </div>

                {/* Cryptographic Linkage Hashes */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-[10px] font-mono text-[#5C5C66] pt-1">
                  <div className="flex items-center gap-1.5 truncate">
                    <Hash className="w-3 h-3 text-[#8E8D99] shrink-0" />
                    <span>Prev Hash:</span>
                    <span className="font-semibold text-[#5C5C66] truncate">{entry.prevHash}</span>
                  </div>
                  <div className="flex items-center gap-1.5 truncate">
                    <Hash className="w-3 h-3 text-[#2B3A8C] shrink-0" />
                    <span>Block Hash:</span>
                    <span className="font-semibold text-[#2B3A8C] truncate">{entry.hash}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
