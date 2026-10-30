"use client";

import React, { useState, useEffect, useMemo } from "react";
import { AlertCircle, GitBranch, GitMerge, ShieldCheck, Building2, Layers, Cpu } from "lucide-react";
import { ProvenanceBadge } from "@/src/components/ProvenanceBadge";
import { SplitDiff } from "@/src/components/SplitDiff";

interface Product {
  id: string;
  code: string;
  name: string;
  division: string;
  isNegativeControl: boolean;
  expected_unaffected: number;
  exposureBookCr: number;
  description?: string;
  pillar_key?: string;
  pillar_title?: string;
  policies: Array<{ id: string; code: string; title: string }>;
  processes: Array<{ id: string; code: string; name: string; owner_role: string; frequency: string }>;
  modules: Array<{ id: string; name: string; category: string; description: string }>;
}

interface PolicyVersion {
  id: string;
  version_label: string;
  effective_date: string;
  status: string;
  redline_diff_summary: string;
  directParents: string[];
  ancestors: string[];
}

interface SectionDiff {
  refPath: string;
  targetHeading: string;
  baseHeading: string;
  isNew: boolean;
  isDeleted?: boolean;
  isModified: boolean;
  oldText: string;
  newText: string;
}

export default function OrganizationPage() {
  const [profile, setProfile] = useState<any>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);

  // Policy version state
  const [selectedPolicyId, setSelectedPolicyId] = useState<string>("pol-credit-risk");
  const [versions, setVersions] = useState<PolicyVersion[]>([]);
  const [edges, setEdges] = useState<any[]>([]);
  const [activeVersion, setActiveVersion] = useState<string>("v3.0");
  const [baseVersion, setBaseVersion] = useState<string>("v1.0");

  // Diff state
  const [diffData, setDiffData] = useState<{
    redlineSummary: string;
    sections: SectionDiff[];
  } | null>(null);
  const [loadingDiff, setLoadingDiff] = useState<boolean>(false);

  // Initial load: Profile & Products
  useEffect(() => {
    let ignore = false;
    fetch("/api/org/profile")
      .then((res) => res.json())
      .then((data) => {
        if (!ignore && data.profile) setProfile(data.profile);
      })
      .catch((err) => console.error("Failed to load org profile:", err));

    fetch("/api/org/products")
      .then((res) => res.json())
      .then((data) => {
        if (!ignore && data.products) {
          setProducts(data.products);
          if (data.products.length > 0) {
            setSelectedProduct(data.products[0]);
            if (data.products[0].policies && data.products[0].policies.length > 0) {
              setSelectedPolicyId(data.products[0].policies[0].id);
            }
          }
        }
      })
      .catch((err) => console.error("Failed to load products:", err));

    return () => {
      ignore = true;
    };
  }, []);

  // When policy changes, load its version graph
  useEffect(() => {
    if (!selectedPolicyId) return;
    let ignore = false;

    fetch(`/api/policies/${selectedPolicyId}/versions`)
      .then((res) => res.json())
      .then((data) => {
        if (ignore) return;
        setVersions(data.versions || []);
        setEdges(data.edges || []);
        if (data.versions && data.versions.length > 0) {
          const latest = data.versions[data.versions.length - 1];
          setActiveVersion(latest.version_label);
          // Pick primary parent or v1.0 as baseline
          const primaryParent = latest.directParents && latest.directParents.length > 0
            ? latest.directParents[0]
            : data.versions[0].version_label;
          setBaseVersion(primaryParent);
        }
      })
      .catch((err) => console.error("Failed to load policy versions:", err));

    return () => {
      ignore = true;
    };
  }, [selectedPolicyId]);

  // When base or active version changes, fetch diff
  useEffect(() => {
    if (!selectedPolicyId || !baseVersion || !activeVersion || baseVersion === activeVersion) {
      return;
    }
    let ignore = false;

    fetch(`/api/policies/compare?policyId=${selectedPolicyId}&baseVersion=${baseVersion}&targetVersion=${activeVersion}`)
      .then((res) => res.json())
      .then((data) => {
        if (ignore) return;
        setDiffData({
          redlineSummary: data.targetVersion?.redlineDiffSummary || "",
          sections: data.sectionDiffs || [],
        });
        setLoadingDiff(false);
      })
      .catch((err) => {
        console.error("Failed to load policy compare:", err);
        if (!ignore) setLoadingDiff(false);
      });

    return () => {
      ignore = true;
    };
  }, [selectedPolicyId, baseVersion, activeVersion]);

  const effectiveDiffData = useMemo(() => {
    if (baseVersion === activeVersion) return null;
    return diffData;
  }, [baseVersion, activeVersion, diffData]);

  // Handle switching product
  const handleSelectProduct = (prod: Product) => {
    setSelectedProduct(prod);
    if (prod.policies && prod.policies.length > 0) {
      setSelectedPolicyId(prod.policies[0].id);
    }
  };

  return (
    <div className="space-y-6">
      {/* Institutional Profile Header */}
      <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <ProvenanceBadge type="Synthetic" />
            <span className="text-xs font-mono text-[#5C5C66]">Institutional Topology &amp; Product/Policy Graph</span>
          </div>
          <h1 className="text-2xl font-bold text-[#1B1B1F]">
            {profile?.name || "Demo Bank (synthetic)"}
          </h1>
          <p className="text-sm text-[#5C5C66] mt-1 font-serif">
            Synthetic Scheduled Commercial Bank workspace. Inspect products, mapped RBI pillars, internal processes, and multi-version policy evolution trees.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="bg-white border border-[#E4E2DC] p-2.5 rounded-lg text-right shadow-2xs">
            <div className="text-[10px] font-mono text-[#5C5C66] uppercase">Loan Book (Advances)</div>
            <div className="text-sm font-bold font-mono text-[#1B1B1F]">
              ₹{(profile?.loan_book_size_cr || 250000).toLocaleString("en-IN")} Cr
            </div>
          </div>
          <div className="bg-white border border-[#E4E2DC] p-2.5 rounded-lg text-right shadow-2xs">
            <div className="text-[10px] font-mono text-[#5C5C66] uppercase">Capital Adequacy (CAR)</div>
            <div className="text-sm font-bold font-mono text-emerald-700">
              {((profile?.car_ratio || 0.165) * 100).toFixed(1)}%
            </div>
          </div>
        </div>
      </div>

      {/* Product Selection Shelf (5 Products) */}
      <div>
        <div className="text-xs font-mono uppercase text-[#5C5C66] mb-2 font-semibold">
          Banking Products Portfolio ({products.length} Active Lines)
        </div>
        <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
          {products.map((prod) => {
            const isSelected = selectedProduct?.id === prod.id;
            return (
              <button
                key={prod.id}
                type="button"
                onClick={() => handleSelectProduct(prod)}
                className={`p-3.5 rounded-lg border text-left transition-all cursor-pointer ${
                  isSelected
                    ? "bg-white border-[#2B3A8C] shadow-md ring-2 ring-[#EEF2FF]"
                    : "bg-white border-[#E4E2DC] hover:border-[#CDC9C0]"
                }`}
              >
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-[10px] font-mono uppercase tracking-wider text-[#5C5C66] truncate max-w-[100px]">
                    {prod.division}
                  </span>
                  {prod.isNegativeControl ? (
                    <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-amber-100 text-amber-900 border border-amber-300 font-bold">
                      NEGATIVE CONTROL
                    </span>
                  ) : (
                    <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200">
                      ₹{(prod.exposureBookCr || 0).toLocaleString("en-IN")} Cr
                    </span>
                  )}
                </div>
                <div className="font-semibold text-xs text-[#1B1B1F] line-clamp-1">{prod.name}</div>
                <div className="text-[11px] text-[#5C5C66] mt-2 flex items-center justify-between">
                  <span className="font-mono text-[10px]">{prod.policies?.length || 0} policies</span>
                  <span className={prod.isNegativeControl ? "text-emerald-700 font-semibold" : "text-[#B91C1C] font-semibold"}>
                    {prod.isNegativeControl ? "0% Credit Exp." : "ECL Applicable"}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Selected Product Detail Card */}
      {selectedProduct && (
        <div className="bg-white border border-[#E4E2DC] rounded-lg p-5 shadow-xs space-y-6">
          {/* Header Info */}
          <div className="flex flex-col md:flex-row md:items-start justify-between gap-4 border-b border-[#E4E2DC] pb-4">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="text-xs font-mono font-bold text-[#2B3A8C] bg-[#EEF2FF] px-2 py-0.5 rounded">
                  {selectedProduct.code}
                </span>
                <span className="text-xs text-[#5C5C66]">Division: {selectedProduct.division}</span>
              </div>
              <h2 className="text-lg font-bold text-[#1B1B1F]">{selectedProduct.name}</h2>
              <p className="text-xs text-[#5C5C66] mt-1 font-serif max-w-2xl">
                {selectedProduct.description}
              </p>
            </div>

            {selectedProduct.isNegativeControl ? (
              <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg text-xs text-amber-900 max-w-sm">
                <div className="font-bold flex items-center gap-1.5 text-amber-950 mb-1">
                  <AlertCircle className="w-4 h-4 text-amber-700" />
                  <span>Negative Control Guardrail Active</span>
                </div>
                Retail deposits represent customer liability balances with 0% credit risk exposure. The compliance engine guarantees zero false-positive ECL impact flags on this product line.
              </div>
            ) : (
              <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg text-xs text-emerald-900 max-w-sm">
                <div className="font-bold flex items-center gap-1.5 text-emerald-950 mb-1">
                  <ShieldCheck className="w-4 h-4 text-emerald-700" />
                  <span>Regulatory Pillar P1 Mapped</span>
                </div>
                Subject to Commercial Bank Asset Classification &amp; Provisioning (IRAC &amp; ECL) directions with calibrated regulatory floors.
              </div>
            )}
          </div>

          {/* Tri-Layer Topology: Processes, Policies & Systems */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            {/* Bound Processes */}
            <div className="p-3 bg-[#FAF9F6] border border-[#E4E2DC] rounded-lg">
              <div className="flex items-center gap-1.5 font-mono text-[11px] uppercase font-semibold text-[#5C5C66] mb-2">
                <Layers className="w-3.5 h-3.5 text-[#2B3A8C]" />
                <span>Operational Processes</span>
              </div>
              <div className="space-y-2">
                {selectedProduct.processes && selectedProduct.processes.length > 0 ? (
                  selectedProduct.processes.map((proc) => (
                    <div key={proc.id} className="p-2 bg-white border border-[#E4E2DC] rounded">
                      <div className="font-semibold text-[#1B1B1F]">{proc.name}</div>
                      <div className="text-[10px] text-[#5C5C66] font-mono mt-0.5">
                        Owner: {proc.owner_role} &bull; {proc.frequency}
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="text-[#5C5C66] font-mono text-[11px]">No mapped processes</div>
                )}
              </div>
            </div>

            {/* Bound Governing Policies */}
            <div className="p-3 bg-[#FAF9F6] border border-[#E4E2DC] rounded-lg">
              <div className="flex items-center gap-1.5 font-mono text-[11px] uppercase font-semibold text-[#5C5C66] mb-2">
                <Building2 className="w-3.5 h-3.5 text-[#2B3A8C]" />
                <span>Internal Governing Policies</span>
              </div>
              <div className="space-y-2">
                {selectedProduct.policies && selectedProduct.policies.length > 0 ? (
                  selectedProduct.policies.map((pol) => {
                    const isSelectedPolicy = selectedPolicyId === pol.id;
                    return (
                      <button
                        key={pol.id}
                        type="button"
                        onClick={() => setSelectedPolicyId(pol.id)}
                        className={`w-full text-left p-2 rounded transition-colors cursor-pointer ${
                          isSelectedPolicy
                            ? "bg-[#EEF2FF] border border-[#C7D2FE] text-[#2B3A8C] font-semibold"
                            : "bg-white border border-[#E4E2DC] text-[#1B1B1F] hover:bg-[#F1EFEA]"
                        }`}
                      >
                        <div className="font-mono text-[11px]">{pol.code}</div>
                        <div className="text-xs truncate">{pol.title}</div>
                      </button>
                    );
                  })
                ) : (
                  <div className="text-[#5C5C66] font-mono text-[11px]">No mapped policies</div>
                )}
              </div>
            </div>

            {/* Bound Systems & Modules */}
            <div className="p-3 bg-[#FAF9F6] border border-[#E4E2DC] rounded-lg">
              <div className="flex items-center gap-1.5 font-mono text-[11px] uppercase font-semibold text-[#5C5C66] mb-2">
                <Cpu className="w-3.5 h-3.5 text-[#2B3A8C]" />
                <span>IT Systems &amp; Modules</span>
              </div>
              <div className="space-y-2">
                {selectedProduct.modules && selectedProduct.modules.length > 0 ? (
                  selectedProduct.modules.map((mod) => (
                    <div key={mod.id} className="p-2 bg-white border border-[#E4E2DC] rounded">
                      <div className="font-semibold text-[#1B1B1F]">{mod.name}</div>
                      <div className="text-[10px] text-[#5C5C66] font-mono mt-0.5">
                        Tier: {mod.category}
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="text-[#5C5C66] font-mono text-[11px]">No mapped modules</div>
                )}
              </div>
            </div>
          </div>

          {/* Interactive Policy Version Evolution Graph */}
          {versions.length > 0 && (
            <div className="space-y-3 pt-2 border-t border-[#E4E2DC]">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <GitBranch className="w-4 h-4 text-[#2B3A8C]" />
                    <span className="text-xs font-bold uppercase tracking-wider text-[#1B1B1F]">
                      Policy Version Graph ({selectedPolicyId})
                    </span>
                  </div>
                  <p className="text-[11px] text-[#5C5C66] mt-0.5 font-serif">
                    Supports linear versioning, skip-version derivations (e.g. v1.0 &rarr; v2.0), and multi-parent merges (v3.0). Click any node to compare.
                  </p>
                </div>

                <div className="flex items-center gap-2 text-xs font-mono">
                  <span className="text-[#5C5C66]">Comparing:</span>
                  <select
                    value={baseVersion}
                    onChange={(e) => setBaseVersion(e.target.value)}
                    className="bg-[#FAF9F6] border border-[#E4E2DC] rounded px-2 py-1 text-xs font-mono"
                  >
                    {versions.map((v) => (
                      <option key={v.id} value={v.version_label}>
                        Base: {v.version_label} ({v.effective_date})
                      </option>
                    ))}
                  </select>
                  <span>&rarr;</span>
                  <select
                    value={activeVersion}
                    onChange={(e) => setActiveVersion(e.target.value)}
                    className="bg-[#FAF9F6] border border-[#E4E2DC] rounded px-2 py-1 text-xs font-mono"
                  >
                    {versions.map((v) => (
                      <option key={v.id} value={v.version_label}>
                        Target: {v.version_label} ({v.effective_date})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Version Graph Node Pills */}
              <div className="flex flex-wrap items-center gap-2 p-3 bg-[#FAF9F6] border border-[#E4E2DC] rounded-lg">
                {versions.map((v, idx) => {
                  const isActive = activeVersion === v.version_label;
                  const isBase = baseVersion === v.version_label;
                  const isMultiParent = v.directParents && v.directParents.length > 1;

                  return (
                    <div key={v.id} className="flex items-center gap-2">
                      {idx > 0 && <span className="text-xs text-[#5C5C66] font-mono">&rarr;</span>}
                      <button
                        type="button"
                        onClick={() => {
                          setActiveVersion(v.version_label);
                          if (v.directParents && v.directParents.length > 0) {
                            setBaseVersion(v.directParents[0]);
                          }
                        }}
                        className={`px-3 py-1.5 rounded text-xs font-mono font-semibold transition-all cursor-pointer flex items-center gap-1.5 ${
                          isActive
                            ? "bg-[#2B3A8C] text-white shadow-xs ring-2 ring-[#EEF2FF]"
                            : isBase
                            ? "bg-[#FAF5FF] border border-[#D8B4FE] text-[#6B21A8]"
                            : "bg-white border border-[#E4E2DC] text-[#1B1B1F] hover:bg-[#F1EFEA]"
                        }`}
                      >
                        {isMultiParent && <GitMerge className="w-3.5 h-3.5 text-amber-300" />}
                        <span>{v.version_label}</span>
                        <span className="text-[10px] font-normal opacity-80">({v.status})</span>
                      </button>
                    </div>
                  );
                })}
              </div>

              {/* Edge Legend */}
              {edges.length > 0 && (
                <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono text-[#5C5C66] px-1">
                  <span className="uppercase font-semibold">Graph Edges:</span>
                  {edges.map((e) => (
                    <span key={e.id} className="bg-white border border-[#E4E2DC] px-2 py-0.5 rounded">
                      {e.sourceLabel} &rarr; {e.targetLabel} ({e.edgeType})
                    </span>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Redline Summary & Live Split Diff */}
          {baseVersion !== activeVersion && effectiveDiffData && (
            <div className="space-y-4 pt-2">
              {effectiveDiffData.redlineSummary && (
                <div className="p-3 bg-[#EEF2FF] border border-[#C7D2FE] rounded-lg text-xs text-[#1E1B4B]">
                  <span className="font-bold font-mono">Redline Summary ({baseVersion} &rarr; {activeVersion}): </span>
                  <span className="font-serif">{effectiveDiffData.redlineSummary}</span>
                </div>
              )}

              {loadingDiff ? (
                <div className="p-8 text-center text-xs font-mono text-[#5C5C66] bg-[#FAF9F6] border border-[#E4E2DC] rounded-lg">
                  Calculating granular policy diff across sections...
                </div>
              ) : effectiveDiffData.sections.length === 0 ? (
                <div className="p-8 text-center text-xs font-mono text-[#5C5C66] bg-[#FAF9F6] border border-[#E4E2DC] rounded-lg">
                  Identical text across these two versions.
                </div>
              ) : (
                effectiveDiffData.sections.map((sec, idx) => (
                  <div key={idx} className="space-y-1">
                    <div className="flex items-center justify-between text-xs font-mono text-[#5C5C66] px-1">
                      <span className="font-semibold text-[#1B1B1F]">
                        {sec.refPath}: {sec.targetHeading || sec.baseHeading}
                      </span>
                      {sec.isModified && (
                        <span className="text-[10px] text-amber-800 bg-amber-50 border border-amber-200 px-1.5 py-0.2 rounded font-mono">
                          Modified
                        </span>
                      )}
                    </div>
                    <SplitDiff
                      oldText={sec.oldText}
                      newText={sec.newText}
                      oldTitle={`Version ${baseVersion} (${sec.baseHeading})`}
                      newTitle={`Version ${activeVersion} (${sec.targetHeading})`}
                    />
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
