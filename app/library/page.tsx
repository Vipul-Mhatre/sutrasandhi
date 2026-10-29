"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { Search, ArrowRight, Sparkles } from "lucide-react";
import { ProvenanceBadge } from "@/src/components/ProvenanceBadge";
import { StatusPill } from "@/src/components/StatusPill";
import { useApp } from "@/src/components/AppContext";

export default function LibraryPage() {
  const { asOfDate } = useApp();
  const [pillars, setPillars] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [isSearching, setIsSearching] = useState(false);

  useEffect(() => {
    fetch("/api/library")
      .then((res) => res.json())
      .then((data) => {
        if (data.pillars) setPillars(data.pillars);
      })
      .catch(() => {});
  }, []);

  const handleSearch = async (q: string) => {
    setSearchQuery(q);
    if (!q.trim()) {
      setSearchResults([]);
      return;
    }
    setIsSearching(true);
    try {
      const res = await fetch(`/api/library?q=${encodeURIComponent(q)}`);
      const data = await res.json();
      setSearchResults(data.results || []);
    } finally {
      setIsSearching(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <ProvenanceBadge type="Official RBI" />
            <span className="text-xs font-mono text-[#5C5C66]">Hierarchical Explorer (P1 &rarr; cp1 &rarr; cp2)</span>
          </div>
          <h1 className="text-2xl font-bold text-[#1B1B1F]">RBI Regulatory Library</h1>
          <p className="text-sm text-[#5C5C66] mt-1 font-serif">
            Official Reserve Bank of India Master Directions and circular instruments. Indexed by pillar, chapters, and numbered sub-clauses with verified evidence.
          </p>
        </div>

        {/* TF-IDF Search Bar */}
        <div className="w-80">
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-2.5 text-[#5C5C66]" />
            <input
              type="text"
              placeholder="TF-IDF Section Search (e.g. 'ecl', 'sicr', 'floor')..."
              value={searchQuery}
              onChange={(e) => handleSearch(e.target.value)}
              className="pl-9 pr-4 py-2 text-xs bg-white border border-[#E4E2DC] rounded-lg w-full focus:outline-hidden shadow-2xs font-mono"
            />
          </div>
        </div>
      </div>

      {/* Instant Search Results Panel if active */}
      {searchQuery.trim() && (
        <div className="bg-white border border-[#2B3A8C] rounded-lg p-4 shadow-sm space-y-3">
          <div className="flex items-center justify-between border-b border-[#E4E2DC] pb-2 text-xs font-semibold">
            <span className="text-[#2B3A8C] flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" />
              <span>TF-IDF Search Results for &ldquo;{searchQuery}&rdquo; ({searchResults.length})</span>
            </span>
            <button
              type="button"
              onClick={() => handleSearch("")}
              className="text-[#5C5C66] hover:text-[#1B1B1F] text-xs"
            >
              Clear Search
            </button>
          </div>

          {searchResults.length === 0 ? (
            <div className="text-xs text-[#5C5C66] py-3 text-center">
              {isSearching ? "Searching index..." : "No matching regulatory sections found."}
            </div>
          ) : (
            <div className="divide-y divide-[#E4E2DC]">
              {searchResults.map((r: any) => (
                <div key={r.id} className="py-2.5 flex items-start justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-[#EEF2FF] text-[#2B3A8C] font-semibold">
                        {r.rbi_ref}
                      </span>
                      <span className="text-xs font-mono font-bold text-[#1B1B1F]">{r.ref_path}</span>
                      <span className="text-xs font-semibold text-[#1B1B1F]">&mdash; {r.heading}</span>
                    </div>
                    <p className="text-xs text-[#3E3E47] font-serif line-clamp-2">{r.summary_text}</p>
                  </div>
                  <Link
                    href={`/library/${r.doc_id}#${r.id}`}
                    className="shrink-0 px-2.5 py-1 text-xs font-medium bg-[#FAF9F6] hover:bg-[#EEF2FF] text-[#2B3A8C] border border-[#C7D2FE] rounded flex items-center gap-1"
                  >
                    <span>View Section</span>
                    <ArrowRight className="w-3 h-3" />
                  </Link>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Regulatory Pillars (P1) Accordion / Cards */}
      <div className="space-y-6">
        {pillars.map((pil) => (
          <div key={pil.id} className="bg-white border border-[#E4E2DC] rounded-lg p-5 shadow-xs space-y-4">
            <div className="border-b border-[#E4E2DC] pb-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-[#EEF2FF] text-[#2B3A8C]">
                    Pillar: {pil.key}
                  </span>
                  <span className="text-xs font-semibold uppercase tracking-wider text-[#5C5C66]">
                    Regulatory Domain
                  </span>
                </div>
                <ProvenanceBadge type="Official RBI" />
              </div>
              <h2 className="text-lg font-bold text-[#1B1B1F]">{pil.title}</h2>
              <p className="text-xs text-[#5C5C66] mt-1 font-serif">{pil.description}</p>
            </div>

            {/* Versioned Documents (cp1) */}
            <div className="space-y-3">
              <div className="text-xs font-semibold text-[#5C5C66] uppercase tracking-wider">
                Instruments &amp; Directions ({pil.documents?.length || 0})
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {pil.documents?.map((doc: any) => {
                  const isRepealed = doc.id === "doc-irac-2025" && asOfDate >= "2027-04-01";
                  const isEffective = doc.effective_date && asOfDate >= doc.effective_date;
                  const status = isRepealed ? "repealed" : isEffective ? "in_force" : "not_yet_effective";

                  return (
                    <div
                      key={doc.id}
                      className={`p-4 rounded-md border transition-all ${
                        doc.version_label === "v3"
                          ? "bg-[#EEF2FF]/30 border-[#C7D2FE]"
                          : "bg-[#FAF9F6] border-[#E4E2DC]"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2 mb-2">
                        <div className="flex items-center gap-2">
                          <span
                            className={`text-xs font-mono font-bold px-2 py-0.5 rounded ${
                              doc.version_label === "v3"
                                ? "bg-[#2B3A8C] text-white"
                                : "bg-gray-200 text-gray-800"
                            }`}
                          >
                            {doc.version_label}
                          </span>
                          <span className="text-xs font-mono font-semibold text-[#1B1B1F]">{doc.rbi_ref}</span>
                        </div>
                        <StatusPill status={status} />
                      </div>

                      <h3 className="font-bold text-sm text-[#1B1B1F] line-clamp-2">{doc.title}</h3>

                      <div className="text-xs text-[#5C5C66] font-mono mt-2 flex items-center justify-between">
                        <span>Issued: {doc.issued_date}</span>
                        <span>Effective: {doc.effective_date || "Draft Stage"}</span>
                      </div>

                      <div className="pt-3 mt-3 border-t border-[#E4E2DC] flex items-center justify-between text-xs">
                        <span className="text-[#5C5C66] font-mono">
                          {doc.chapter_count} chaps &bull; {doc.section_count} sections &bull; {doc.para_count} paras
                        </span>

                        <Link
                          href={`/library/${doc.id}`}
                          className="font-semibold text-[#2B3A8C] hover:underline flex items-center gap-1"
                        >
                          <span>Explore Hierarchy</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </Link>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
