"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Compass,
  BookOpen,
  GitFork,
  GitCompare,
  FileCheck2,
  Building2,
  Share2,
  FileSpreadsheet,
  Workflow,
  History,
  Gauge,
  HelpCircle,
  Database,
  ChevronDown,
  User,
  CheckCircle,
  ShieldCheck,
} from "lucide-react";
import { useApp, UserRole } from "./AppContext";
import { AsOfControl } from "./AsOfControl";

const NAV_ITEMS = [
  { href: "/monitor", label: "Monitor & Explore", icon: ShieldCheck, description: "Unified Command Center: DAG Version Flow, Split Diff & AI Assistant" },
  { href: "/", label: "Radar", icon: Compass, description: "Change event horizon & countdowns" },
  { href: "/library", label: "Library", icon: BookOpen, description: "RBI corpus hierarchy (P1 -> cp1 -> cp2)" },
  { href: "/lineage", label: "Lineage", icon: GitFork, description: "Multi-hop circular graph & as-of status" },
  { href: "/compare", label: "Compare", icon: GitCompare, description: "v1 vs v2 split diff & amendments" },
  { href: "/ledger", label: "Ledger", icon: FileCheck2, description: "Normative obligation registry" },
  { href: "/organization", label: "Organization", icon: Building2, description: "Demo Bank products & policy graphs" },
  { href: "/impact", label: "Impact", icon: Share2, description: "Tri-layer ripple (Policy, Process, System)" },
  { href: "/assessments/ecl-2026-irac", label: "Assessments", icon: FileSpreadsheet, description: "Severity & loan book exposure" },
  { href: "/admin/pipeline", label: "Admin Pipeline", icon: Workflow, description: "8-step DAG, alerts & rollback" },
  { href: "/audit", label: "Audit", icon: History, description: "SHA-256 tamper-evident decision trace" },
  { href: "/evaluation", label: "Evaluation", icon: Gauge, description: "Pipeline accuracy & adversarial benchmarks" },
  { href: "/about", label: "About", icon: HelpCircle, description: "Architecture, trust model & hackathon brief" },
];

const ROLES: UserRole[] = [
  "Compliance Analyst",
  "Product Owner",
  "Admin",
  "Compliance Officer",
  "Auditor",
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { role, setRole, snapshotId, institutionName } = useApp();
  const [roleMenuOpen, setRoleMenuOpen] = useState(false);

  // If on the unified Command Center page, let it render its custom full-screen chrome
  if (pathname === "/monitor") {
    return <>{children}</>;
  }

  return (
    <div className="flex h-screen bg-[#F7F6F3] text-[#1B1B1F] overflow-hidden">
      {/* Sidebar Navigation */}
      <aside className="w-64 bg-white border-r border-[#E4E2DC] flex flex-col shrink-0 select-none">
        {/* Brand Header */}
        <div className="p-4 border-b border-[#E4E2DC]">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#2B3A8C] text-white flex items-center justify-center font-bold text-base shadow-xs">
              सूत्र
            </div>
            <div>
              <div className="font-bold text-base tracking-tight text-[#1B1B1F]">Sutrasandhi</div>
              <div className="text-[10px] text-[#5C5C66] tracking-wide font-mono">REGULATORY LINEAGE</div>
            </div>
          </Link>
        </div>

        {/* Institution Context Card */}
        <div className="p-3 mx-3 mt-3 bg-[#FAF9F6] border border-[#E4E2DC] rounded-md">
          <div className="flex items-center gap-2">
            <Building2 className="w-4 h-4 text-[#B45309]" />
            <div>
              <div className="text-xs font-semibold text-[#1B1B1F] line-clamp-1">Demo Bank (synthetic)</div>
              <div className="text-[10px] text-[#5C5C66] font-mono">Scheduled Commercial Bank</div>
            </div>
          </div>
        </div>

        {/* Nav Links */}
        <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive =
              item.href === "/"
                ? pathname === "/"
                : pathname.startsWith(item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 px-3 py-2 rounded-md text-xs font-medium transition-colors ${
                  isActive
                    ? "bg-[#2B3A8C] text-white shadow-xs font-semibold"
                    : "text-[#3E3E47] hover:bg-[#F1EFEA] hover:text-[#1B1B1F]"
                }`}
                title={item.description}
              >
                <Icon className={`w-4 h-4 shrink-0 ${isActive ? "text-white" : "text-[#5C5C66]"}`} />
                <span className="truncate">{item.label}</span>
                {item.label === "Admin Pipeline" && (
                  <span className={`ml-auto text-[9px] px-1.5 py-0.2 rounded font-mono ${
                    isActive ? "bg-white/20 text-white" : "bg-purple-100 text-purple-800"
                  }`}>
                    DAG
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        {/* Bottom Snapshot Status */}
        <div className="p-3 border-t border-[#E4E2DC] bg-[#FAF9F6] text-xs">
          <div className="flex items-center justify-between text-[#5C5C66]">
            <span className="flex items-center gap-1.5 font-mono text-[11px]">
              <Database className="w-3.5 h-3.5 text-[#2B3A8C]" />
              <span>Snapshot:</span>
            </span>
            <span className="font-mono text-[10px] bg-white border border-[#E4E2DC] px-1.5 py-0.5 rounded text-[#1B1B1F]">
              {snapshotId.slice(0, 16)}
            </span>
          </div>
        </div>
      </aside>

      {/* Main Container */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Regulatory Governance Banner */}
        <div className="bg-[#FFFBEB] border-b border-[#FDE68A] px-4 py-1.5 text-xs text-[#92400E] flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-[#B45309] animate-pulse" />
            <span className="font-medium">
              Connected to Supabase. Regulatory text grounded in official Reserve Bank of India documents.
            </span>
          </div>
          <span className="font-mono text-[11px] text-[#B45309] font-medium hidden sm:inline">
            Azentio Regulatory Change & Impact Center
          </span>
        </div>

        {/* Top Operational Header */}
        <header className="h-14 bg-white border-b border-[#E4E2DC] px-6 flex items-center justify-between shrink-0 shadow-2xs">
          {/* Breadcrumb / Section context */}
          <div className="flex items-center gap-2 text-xs">
            <span className="text-[#5C5C66]">Institutional Point of View:</span>
            <span className="font-semibold text-[#1B1B1F] bg-[#F1EFEA] px-2 py-0.5 rounded font-mono">
              {institutionName || "Demo Bank (synthetic)"}
            </span>
          </div>

          {/* Controls: As-Of Date + Role Switcher */}
          <div className="flex items-center gap-4">
            <AsOfControl />

            {/* Role & Workspace Mode Switcher */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setRoleMenuOpen(!roleMenuOpen)}
                className="flex items-center gap-2 bg-[#F1EFEA] hover:bg-[#E7E4DC] border border-[#CDC9C0] rounded-md px-3 py-1 text-xs transition-colors cursor-pointer"
              >
                <User className="w-3.5 h-3.5 text-[#5C5C66]" />
                <span className="text-[#5C5C66]">Role:</span>
                <span className="font-semibold text-[#1B1B1F]">{role}</span>
                <ChevronDown className="w-3.5 h-3.5 text-[#5C5C66]" />
              </button>

              {roleMenuOpen && (
                <div className="absolute right-0 mt-1 w-56 bg-white border border-[#E4E2DC] rounded-lg shadow-lg z-50 py-1.5 text-xs">
                  <div className="px-3 py-1 text-[10px] uppercase font-semibold text-[#5C5C66] tracking-wider border-b border-[#E4E2DC]">
                    Switch Perspective / Mode
                  </div>
                  {ROLES.map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => {
                        setRole(r);
                        setRoleMenuOpen(false);
                      }}
                      className={`w-full text-left px-3 py-2 flex items-center justify-between hover:bg-[#F7F6F3] ${
                        role === r ? "bg-[#EEF2FF] text-[#2B3A8C] font-semibold" : "text-[#1B1B1F]"
                      }`}
                    >
                      <span>{r}</span>
                      {role === r && <CheckCircle className="w-3.5 h-3.5 text-[#2B3A8C]" />}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Content Area */}
        <main className="flex-1 overflow-y-auto p-6">
          <div className="max-w-7xl mx-auto">{children}</div>
        </main>
      </div>
    </div>
  );
}
