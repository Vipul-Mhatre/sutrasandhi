"use client";

import React from "react";
import { ProvenanceBadge } from "@/src/components/ProvenanceBadge";

export default function AboutPage() {
  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <div className="flex items-center gap-2 mb-1">
          <ProvenanceBadge type="Official RBI" />
          <ProvenanceBadge type="Synthetic" />
        </div>
        <h1 className="text-2xl font-bold text-[#1B1B1F]">About Sutrasandhi</h1>
        <p className="text-sm text-[#5C5C66] mt-1 font-serif">
          Enterprise Regulatory Change Management Platform for Demo Bank (synthetic).
        </p>
      </div>

      <div className="bg-white border border-[#E4E2DC] rounded-lg p-6 shadow-xs space-y-4 text-xs leading-relaxed text-[#3E3E47]">
        <h2 className="text-base font-bold text-[#1B1B1F]">Core Mission &amp; Tagline</h2>
        <blockquote className="border-l-4 border-[#2B3A8C] pl-4 py-1 italic font-serif text-sm text-[#1B1B1F]">
          &ldquo;Every circular points to another circular. Sutrasandhi resolves the chain, so you act on the rule that is actually in force, and see what it changes for you, with every claim traceable to a source paragraph.&rdquo;
        </blockquote>

        <h3 className="text-sm font-bold text-[#1B1B1F] pt-3">Architectural Principles</h3>
        <ul className="list-disc pl-5 space-y-2">
          <li>
            <strong>LLM proposes, code decides, humans approve:</strong> Zero fabricated facts, zero hallucinated paragraph citations. Every extracted claim is verified byte-for-byte using deterministic normalization.
          </li>
          <li>
            <strong>Parallel 4-Stage DAG:</strong> Orchestrated via TypeScript Promise.all fan-out without external heavyweight agent frameworks or microservices.
          </li>
          <li>
            <strong>Dual Operational Views:</strong> User Workspace for Compliance Analysts and Product Owners; Admin Control Plane for live pipeline DAG visualization, structured alert triage, and 1-click SQLite snapshot rollback.
          </li>
          <li>
            <strong>Deterministic Financial Impact:</strong> Level 3 Portfolio Exposure Calculator computes capital provisioning deltas strictly using verified numeric parameters over Demo Bank&apos;s synthetic loan book.
          </li>
          <li>
            <strong>Azentio Integration Alignment:</strong> Designed as a &ldquo;Regulatory Change &amp; Impact Center&rdquo; that sits cleanly alongside lending, core banking (CASA), and compliance ledger suites.
          </li>
        </ul>
      </div>
    </div>
  );
}
