"use client";

import React, { useState, useEffect } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, CheckCircle2, Hash, Search } from "lucide-react";
import { ProvenanceBadge } from "@/src/components/ProvenanceBadge";
import { StatusPill } from "@/src/components/StatusPill";
import { useApp } from "@/src/components/AppContext";

export default function DocumentHierarchyPage() {
  const params = useParams();
  const id = params?.id as string;
  const { asOfDate } = useApp();

  const [document, setDocument] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [filterText, setFilterText] = useState("");

  useEffect(() => {
    fetch(`/api/library/${id}`)
      .then((res) => res.json())
      .then((data) => {
        if (data.document) setDocument(data.document);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <div className="p-8 text-center text-xs font-mono text-[#5C5C66]">
        Loading regulatory hierarchy for {id}...
      </div>
    );
  }

  if (!document) {
    return (
      <div className="p-8 text-center text-xs text-rose-700">
        Regulatory document not found.
      </div>
    );
  }

  const isRepealed = document.id === "doc-irac-2025" && asOfDate >= "2027-04-01";
  const isEffective = document.effective_date && asOfDate >= document.effective_date;
  const status = isRepealed ? "repealed" : isEffective ? "in_force" : "not_yet_effective";

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div>
        <Link
          href="/library"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2B3A8C] hover:underline mb-3"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Regulatory Library</span>
        </Link>

        <div className="flex items-start justify-between">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <ProvenanceBadge type={document.provenance === "official" ? "Official RBI" : "Synthetic"} />
              <span className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-[#EEF2FF] text-[#2B3A8C]">
                {document.rbi_ref}
              </span>
              <StatusPill status={status} />
            </div>
            <h1 className="text-2xl font-bold text-[#1B1B1F]">{document.title}</h1>
            <p className="text-xs text-[#5C5C66] mt-1 font-mono">
              Pillar: {document.pillar_title} | Version: {document.version_label} | Issued: {document.issued_date} | Effective: {document.effective_date || "Draft"}
            </p>
          </div>

          <div className="w-72">
            <div className="relative">
              <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-[#5C5C66]" />
              <input
                type="text"
                placeholder="Filter sections or paragraphs..."
                value={filterText}
                onChange={(e) => setFilterText(e.target.value)}
                className="pl-8 pr-3 py-1.5 text-xs bg-white border border-[#E4E2DC] rounded-md w-full focus:outline-hidden font-mono"
              />
            </div>
          </div>
        </div>
      </div>

      {/* RBI source verification — honest grounding status */}
      {document.sourceVerification && (
        <div
          className={`border rounded-lg p-4 text-xs ${
            document.sourceVerification.verified
              ? "bg-emerald-50/40 border-emerald-200"
              : "bg-amber-50/40 border-amber-200"
          }`}
        >
          <div className="font-mono font-semibold text-[11px] uppercase tracking-wider text-[#5C5C66] mb-1.5">
            RBI Source Verification
          </div>
          {document.sourceVerification.verified ? (
            <p className="text-[#1B1B1F]">
              Source URL content matches this document; {document.sourceVerification.groundedParagraphs} paragraph(s) grounded in genuine RBI PDF text ({document.sourceVerification.groundingPct}%).
            </p>
          ) : (
            <div className="space-y-1 text-[#1B1B1F]">
              <p>
                <span className="font-semibold">Synthetic demo text</span> — the RBI source link below points to an unrelated genuine notification
                ({document.sourceVerification.actualRbiTitle || "content mismatch"}), not this document. Do not cite as RBI.
              </p>
              <p className="font-mono text-[11px]">
                RBI link:{" "}
                <a
                  href={document.source_url}
                  target="_blank"
                  rel="noreferrer"
                  className="text-[#2B3A8C] underline break-all"
                >
                  {document.source_url}
                </a>
              </p>
              <p className="text-[#5C5C66]">
                PDF grounding: {document.sourceVerification.realPdfAvailable
                  ? `${document.sourceVerification.groundedParagraphs} grounded (${document.sourceVerification.groundingPct}%)`
                  : "no genuine PDF fetchable (RBI CDN bot-wall) — see data/eval/source-audit.json"}.
              </p>
            </div>
          )}
        </div>
      )}

      {/* Chapters (cp1) and Sections (cp2) Hierarchy */}
      <div className="space-y-6">
        {document.chapters?.map((chap: any) => (
          <div key={chap.id} className="bg-white border border-[#E4E2DC] rounded-lg shadow-xs overflow-hidden">
            {/* Chapter Header (cp1) */}
            <div className="bg-[#FAF9F6] border-b border-[#E4E2DC] p-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-[#E7E4DC] text-[#1B1B1F]">
                  {chap.ref_path}
                </span>
                <h2 className="font-bold text-sm text-[#1B1B1F]">{chap.heading}</h2>
              </div>
              <span className="text-[11px] font-mono text-[#5C5C66]">
                {chap.sections?.length || 0} Sub-clauses (cp2)
              </span>
            </div>

            {/* Sections (cp2) */}
            <div className="divide-y divide-[#E4E2DC]">
              {chap.sections?.map((sec: any) => {
                const tfidfTerms = sec.tfidf_terms_json ? JSON.parse(sec.tfidf_terms_json) : [];

                return (
                  <div key={sec.id} id={sec.id} className="p-5 space-y-3">
                    <div className="flex items-start justify-between">
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <span className="text-xs font-mono font-bold text-[#2B3A8C]">{sec.ref_path}</span>
                          <h3 className="font-semibold text-sm text-[#1B1B1F]">{sec.heading}</h3>
                        </div>

                        {/* Section Summary Card with Verified Span */}
                        {sec.summary_text && (
                          <div className="mt-2 p-3 bg-[#FAF9F6] border border-[#E4E2DC] rounded-md text-xs font-serif text-[#3E3E47]">
                            <div className="text-[10px] uppercase font-mono font-semibold text-[#5C5C66] mb-1 flex items-center gap-1.5">
                              <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                              <span>Verified Section Summary</span>
                            </div>
                            <p className="leading-relaxed">&ldquo;{sec.summary_text}&rdquo;</p>
                          </div>
                        )}
                      </div>

                      {/* TF-IDF Keywords */}
                      <div className="flex flex-wrap gap-1 max-w-xs justify-end">
                        {tfidfTerms.map((t: string) => (
                          <span
                            key={t}
                            className="bg-[#F1EFEA] border border-[#CDC9C0] px-1.5 py-0.2 rounded text-[10px] font-mono text-[#5C5C66]"
                          >
                            #{t}
                          </span>
                        ))}
                      </div>
                    </div>

                    {/* Numbered Paragraphs List */}
                    <div className="space-y-2 pt-2">
                      {sec.paragraphs?.map((p: any) => (
                        <div
                          key={p.id}
                          id={`para-${p.ref_path.toLowerCase().replace(/[^a-z0-9]/g, "-")}`}
                          className="p-3 bg-white hover:bg-[#FAF9F6] border border-[#E4E2DC] rounded-md transition-colors text-xs font-serif leading-relaxed text-[#1B1B1F] flex items-start gap-3 group"
                        >
                          <div className="shrink-0 flex items-center gap-1 font-mono text-[11px] font-bold text-[#2B3A8C] pt-0.5">
                            <Hash className="w-3 h-3 text-[#5C5C66]" />
                            <span>{p.ref_path}</span>
                          </div>

                          <div className="flex-1">{p.text}</div>

                          <div className="text-right shrink-0">
                            <span className="text-[10px] font-mono text-[#5C5C66] opacity-0 group-hover:opacity-100 transition-opacity">
                              Page {p.page}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
