"use client";

import React, { useState } from "react";
import { AlertCircle } from "lucide-react";
import { ProvenanceBadge } from "@/src/components/ProvenanceBadge";
import { SplitDiff } from "@/src/components/SplitDiff";

interface Product {
  id: string;
  name: string;
  division: string;
  isNegativeControl?: boolean;
  governingPolicy: string;
  policyVersions: string[];
  mappedPillar: string;
  status: "affected" | "unaffected";
}

const PRODUCTS: Product[] = [
  {
    id: "prod-1",
    name: "Home Loan (Retail Mortgage)",
    division: "Retail Lending",
    governingPolicy: "POL-CR-01: Retail Credit Provisioning & Staging Policy",
    policyVersions: ["v1.0", "v1.1", "v2.0", "v3.0"],
    mappedPillar: "Commercial Bank Asset Classification & ECL (P1)",
    status: "affected",
  },
  {
    id: "prod-2",
    name: "MSME Working Capital Loan",
    division: "Commercial Lending",
    governingPolicy: "POL-CR-02: Commercial Loan Underwriting & ECL Staging",
    policyVersions: ["v1.0", "v2.0"],
    mappedPillar: "Commercial Bank Asset Classification & ECL (P1)",
    status: "affected",
  },
  {
    id: "prod-3",
    name: "Unsecured Personal Loan",
    division: "Retail Lending",
    governingPolicy: "POL-CR-03: Unsecured Consumer Credit Provisioning",
    policyVersions: ["v1.0", "v2.0"],
    mappedPillar: "Commercial Bank Asset Classification & ECL (P1)",
    status: "affected",
  },
  {
    id: "prod-4",
    name: "Treasury Investment Portfolio",
    division: "Treasury",
    governingPolicy: "POL-TR-01: Investment Valuation & Stressed Asset Reserve",
    policyVersions: ["v1.0", "v1.2"],
    mappedPillar: "Commercial Bank Asset Classification & ECL (P1)",
    status: "affected",
  },
  {
    id: "prod-5",
    name: "Savings Account (Deposit CASA)",
    division: "Retail Banking",
    isNegativeControl: true,
    governingPolicy: "POL-DEP-01: Core Deposit & CASA Operations Policy",
    policyVersions: ["v1.0"],
    mappedPillar: "Deposit Regulations & Interest Rate Direction",
    status: "unaffected",
  },
];

export default function OrganizationPage() {
  const [selectedProduct, setSelectedProduct] = useState<Product>(PRODUCTS[0]);
  const [activeDiffVersion, setActiveDiffVersion] = useState<string>("v2.0");

  const v1PolicyText = `Section 3.2 - Standard Loan Provisioning
1. All standard retail home loan accounts shall be provisioned at 0.40% on total outstanding balance.
2. Incurred loss classification shall be updated at month-end based strictly on DPD thresholds (>90 DPD for NPA).`;

  const v2PolicyText = `Section 3.2 - Expected Credit Loss Staging & Provisioning
1. All performing retail home loan accounts shall be classified into Stage 1 (12-month ECL) or Stage 2 (Lifetime ECL where significant increase in credit risk is detected).
2. Minimum ECL provision floor of 0.45% shall apply across calibrated risk bands.`;

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <ProvenanceBadge type="Synthetic" />
            <span className="text-xs font-mono text-[#5C5C66]">Institutional Topology Workspace</span>
          </div>
          <h1 className="text-2xl font-bold text-[#1B1B1F]">Demo Bank Banking Products &amp; Policy Versions</h1>
          <p className="text-sm text-[#5C5C66] mt-1 font-serif">
            Select a banking product to inspect mapped RBI regulatory pillars (P1), internal governing policies, and version evolution graphs.
          </p>
        </div>

        <div className="text-xs bg-[#FAF9F6] border border-[#E4E2DC] p-2 rounded text-[#5C5C66]">
          Entity: <strong className="text-[#1B1B1F]">Demo Bank (synthetic)</strong> | Scheduled Commercial Bank
        </div>
      </div>

      {/* Product Selector Cards */}
      <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
        {PRODUCTS.map((prod) => {
          const isSelected = selectedProduct.id === prod.id;
          return (
            <button
              key={prod.id}
              type="button"
              onClick={() => setSelectedProduct(prod)}
              className={`p-3.5 rounded-lg border text-left transition-all cursor-pointer ${
                isSelected
                  ? "bg-white border-[#2B3A8C] shadow-md ring-2 ring-[#EEF2FF]"
                  : "bg-white border-[#E4E2DC] hover:border-[#CDC9C0]"
              }`}
            >
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-[10px] font-mono uppercase tracking-wider text-[#5C5C66]">
                  {prod.division}
                </span>
                {prod.isNegativeControl ? (
                  <span className="text-[9px] font-mono px-1 py-0.2 rounded bg-amber-100 text-amber-800 font-bold">
                    NEGATIVE CONTROL
                  </span>
                ) : (
                  <span className="text-[9px] font-mono px-1 py-0.2 rounded bg-emerald-100 text-emerald-800">
                    Active Loan
                  </span>
                )}
              </div>
              <div className="font-semibold text-xs text-[#1B1B1F] line-clamp-1">{prod.name}</div>
              <div className="text-[11px] text-[#5C5C66] mt-2 flex items-center justify-between">
                <span>{prod.policyVersions.length} versions</span>
                <span className={prod.status === "affected" ? "text-[#B91C1C] font-semibold" : "text-emerald-700"}>
                  {prod.status === "affected" ? "ECL Impact" : "Unaffected"}
                </span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Selected Product Detail & Version Graph */}
      <div className="bg-white border border-[#E4E2DC] rounded-lg p-5 shadow-xs space-y-5">
        <div className="flex items-start justify-between border-b border-[#E4E2DC] pb-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="text-xs font-mono font-bold text-[#2B3A8C] bg-[#EEF2FF] px-2 py-0.5 rounded">
                Product: {selectedProduct.name}
              </span>
              <span className="text-xs text-[#5C5C66]">({selectedProduct.division})</span>
            </div>
            <h3 className="font-bold text-base text-[#1B1B1F]">{selectedProduct.governingPolicy}</h3>
            <p className="text-xs text-[#5C5C66] mt-0.5">
              Mapped RBI Regulatory Pillar: <strong className="text-[#1B1B1F]">{selectedProduct.mappedPillar}</strong>
            </p>
          </div>

          {selectedProduct.isNegativeControl && (
            <div className="bg-amber-50 border border-amber-200 rounded p-2.5 text-xs text-amber-800 max-w-sm">
              <div className="font-bold flex items-center gap-1 mb-0.5">
                <AlertCircle className="w-3.5 h-3.5" />
                <span>Negative Control Guardrail Active</span>
              </div>
              Deposit accounts carry zero credit provisioning obligation. Pipeline guarantees 0% false positives.
            </div>
          )}
        </div>

        {/* Version Graph Evolution Strip */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#5C5C66]">
              Internal Policy Version Graph (Click any version node to inspect split diff)
            </span>
            <span className="text-xs font-mono text-[#5C5C66]">
              Active Diff: <strong className="text-[#2B3A8C]">v1.0 vs {activeDiffVersion}</strong>
            </span>
          </div>

          <div className="flex items-center gap-3 p-3 bg-[#FAF9F6] border border-[#E4E2DC] rounded-md">
            {selectedProduct.policyVersions.map((ver, idx) => {
              const isSelected = activeDiffVersion === ver;
              return (
                <React.Fragment key={ver}>
                  {idx > 0 && <span className="text-xs font-mono text-[#5C5C66]">&rarr;</span>}
                  <button
                    type="button"
                    onClick={() => setActiveDiffVersion(ver)}
                    className={`px-3 py-1.5 rounded-md text-xs font-mono font-semibold transition-all cursor-pointer ${
                      isSelected
                        ? "bg-[#2B3A8C] text-white shadow-xs ring-2 ring-[#EEF2FF]"
                        : "bg-white border border-[#E4E2DC] text-[#1B1B1F] hover:bg-[#F1EFEA]"
                    }`}
                  >
                    <span>{ver}</span>
                    {idx === 0 ? " (Baseline)" : idx === selectedProduct.policyVersions.length - 1 ? " (Target Redline)" : ""}
                  </button>
                </React.Fragment>
              );
            })}
          </div>
        </div>

        {/* Live Split Diff for Selected Version */}
        <div className="space-y-2">
          <div className="text-xs font-semibold uppercase tracking-wider text-[#5C5C66]">
            Side-by-Side Policy Evolution Diff (v1.0 vs {activeDiffVersion})
          </div>
          <SplitDiff
            oldText={v1PolicyText}
            newText={v2PolicyText}
            oldTitle="Policy v1.0 (Incurred Loss Provisioning)"
            newTitle={`Policy ${activeDiffVersion} (ECL Staging Mandate)`}
          />
        </div>
      </div>
    </div>
  );
}
