import { NextResponse } from "next/server";
import { getSupabase } from "@/src/server/db/supabase";

export interface RegionSummary {
  id: string;
  name: string;
  country: string;
  badge: string;
  docCount: number;
  activePillar: string;
}

// Default high-fidelity seeded demo data for regions when Supabase has fewer than 2 documents for that regulator
const REGION_DEMO_DATA: Record<string, any> = {
  SAMA: {
    name: "SAMA",
    country: "Saudi Arabia",
    badge: "🇸🇦",
    activePillar: "Responsible Finance & AI Governance Framework",
    nodes: [
      {
        id: "sama-circ-2024-49",
        label: "SAMA Circular No. 2024/49",
        subLabel: "Responsible Lending Principles",
        ref: "SAMA/RES/2024-49",
        publishedDate: "15 Jan 2024",
        effectiveDate: "01 Jul 2024",
        badge: "Original",
        badgeColor: "gray",
        kind: "directions",
        versionLabel: "v1",
      },
      {
        id: "sama-amend-2025-12",
        label: "SAMA Circular No. 2025-12/34",
        subLabel: "Framework for AI in Credit Decisioning",
        ref: "SAMA/AI-CREDIT/2025-12",
        publishedDate: "20 Jun 2025",
        effectiveDate: "01 Jan 2026",
        badge: "Amendment",
        badgeColor: "blue",
        kind: "amendment",
        versionLabel: "v2",
        parentId: "sama-circ-2024-49",
      },
      {
        id: "sama-md-2026-01",
        label: "SAMA Master Direction No. 2026-01",
        subLabel: "Algorithmic Governance & Explainability",
        ref: "SAMA/GOV/2026-01",
        publishedDate: "10 Feb 2026",
        effectiveDate: "01 May 2026",
        badge: "Further Amendment",
        badgeColor: "green",
        kind: "directions",
        versionLabel: "v3a",
        parentId: "sama-amend-2025-12",
      },
      {
        id: "sama-circ-2026-07",
        label: "SAMA Circular No. 2026-07",
        subLabel: "Clarification on Model Audit & Validation",
        ref: "SAMA/AUDIT/2026-07",
        publishedDate: "12 Jul 2026",
        effectiveDate: "01 Sep 2026",
        badge: "Clarification",
        badgeColor: "purple",
        kind: "clarification",
        versionLabel: "v3b",
        parentId: "sama-amend-2025-12",
      },
    ],
    edges: [
      { id: "e1", source: "sama-circ-2024-49", target: "sama-amend-2025-12", label: "amends" },
      { id: "e2", source: "sama-amend-2025-12", target: "sama-md-2026-01", label: "amends" },
      { id: "e3", source: "sama-amend-2025-12", target: "sama-circ-2026-07", label: "refers_to" },
    ],
    sampleDiffs: [],
    keyChange: "Introduces mandatory model explainability, quarterly bias audits, and explicit adverse-action disclosures for all automated credit decisioning models.",
  },
  CBUAE: {
    name: "CBUAE",
    country: "UAE",
    badge: "🇦🇪",
    activePillar: "Capital Adequacy & Corporate Governance Standards",
    nodes: [
      {
        id: "cbuae-168e1a993b1097aa",
        label: "Regulations Re Capital Adequacy",
        subLabel: "Base Regulation",
        ref: "CBUAE-REGULATIONS-RE-CAPITAL-ADEQUACY",
        publishedDate: "15 Dec 2017",
        effectiveDate: "In-Force",
        badge: "Base Regulation",
        badgeColor: "gray",
        kind: "regulation",
        versionLabel: "v1.0 (Base Regulation)",
      },
      {
        id: "cbuae-592f2d863e1ae97e",
        label: "Standards for Capital Adequacy of Banks in the UAE",
        subLabel: "Technical Standards",
        ref: "CBUAE-STANDARDS-CAPITAL-ADEQUACY-BANKS-UAE",
        publishedDate: "18 Jul 2018",
        effectiveDate: "In-Force",
        badge: "Standards",
        badgeColor: "blue",
        kind: "standard",
        versionLabel: "v1.0-STD (Mandatory Standards)",
        parentId: "cbuae-168e1a993b1097aa",
      },
      {
        id: "cbuae-57b4467c63cc2078",
        label: "Guidance for Capital Adequacy of Banks in the UAE",
        subLabel: "Regulatory Guidance",
        ref: "CBUAE-GUIDANCE-CAPITAL-ADEQUACY-BANKS-UAE",
        publishedDate: "20 Nov 2018",
        effectiveDate: "In-Force",
        badge: "Guidance",
        badgeColor: "emerald",
        kind: "guidance",
        versionLabel: "v1.1-GUI (Regulatory Guidance)",
        parentId: "cbuae-592f2d863e1ae97e",
      },
      {
        id: "cbuae-643d78a93eba10d1",
        label: "Minimum Capital for Banks Regulation",
        subLabel: "Prudential Capital Floor",
        ref: "CBUAE-MINIMUM-CAPITAL-BANKS-REGULATION",
        publishedDate: "10 Feb 2019",
        effectiveDate: "In-Force",
        badge: "Amendment",
        badgeColor: "blue",
        kind: "regulation",
        versionLabel: "v1.2 (Capital Floor)",
        parentId: "cbuae-168e1a993b1097aa",
      },
      {
        id: "cbuae-0dc87c9bcb065a0f",
        label: "Countercyclical Capital Buffer on Credit Exposures",
        subLabel: "Macroprudential Buffer",
        ref: "CBUAE-COUNTERCYCLICAL-CAPITAL-BUFFER",
        publishedDate: "05 Jun 2019",
        effectiveDate: "In-Force",
        badge: "Further Amendment",
        badgeColor: "green",
        kind: "regulation",
        versionLabel: "v2.0 (Macroprudential Buffer)",
        parentId: "cbuae-592f2d863e1ae97e",
      },
      {
        id: "cbuae-3eccc027b322311d",
        label: "Accounting Provisions and Capital Requirements - Transitional",
        subLabel: "ECL Transitional Relief",
        ref: "CBUAE-REGULATION-REGARDING-ACCOUNTING-PROVISIONS-AND-CAPITAL-REQUIREMENTS-TRANSITIONAL",
        publishedDate: "15 Apr 2020",
        effectiveDate: "In-Force",
        badge: "Clarification",
        badgeColor: "purple",
        kind: "regulation",
        versionLabel: "v2.1-TRANS (Transitional Relief)",
        parentId: "cbuae-168e1a993b1097aa",
      },
      {
        id: "cbuae-e597aa5d1bfb3b67",
        label: "Capital Adequacy Integrated Overview",
        subLabel: "Basel III Framework",
        ref: "CBUAE-CAPITAL-ADEQUACY",
        publishedDate: "01 Oct 2020",
        effectiveDate: "In-Force",
        badge: "Direction",
        badgeColor: "blue",
        kind: "regulation",
        versionLabel: "v2.2 (Integrated Framework)",
        parentId: "cbuae-0dc87c9bcb065a0f",
      },
      {
        id: "cbuae-c55ab6805714e230",
        label: "Corporate Governance Regulation for Banks",
        subLabel: "Governance Base",
        ref: "CBUAE-CORPORATE-GOVERNANCE-REGULATION-BANKS",
        publishedDate: "18 Jul 2019",
        effectiveDate: "In-Force",
        badge: "Base Regulation",
        badgeColor: "gray",
        kind: "regulation",
        versionLabel: "Gov-v1.0 (Governance Base)",
      },
      {
        id: "cbuae-2a2c8cc5f387ccf5",
        label: "Corporate Governance Standards for Banks",
        subLabel: "Governance Standards",
        ref: "CBUAE-CORPORATE-GOVERNANCE-STANDARDS-BANKS",
        publishedDate: "18 Jul 2019",
        effectiveDate: "In-Force",
        badge: "Standards",
        badgeColor: "blue",
        kind: "standard",
        versionLabel: "Gov-v1.1 (Governance Standards)",
        parentId: "cbuae-c55ab6805714e230",
      },
      {
        id: "cbuae-5c2dffa881f1e0d9",
        label: "Governance, Internal Control and Shareholding",
        subLabel: "Internal Controls",
        ref: "CBUAE-GOVERNANCE-INTERNAL-CONTROL-AND-SHAREHOLDING",
        publishedDate: "12 May 2020",
        effectiveDate: "In-Force",
        badge: "Further Amendment",
        badgeColor: "green",
        kind: "regulation",
        versionLabel: "Gov-v2.0 (Internal Controls)",
        parentId: "cbuae-2a2c8cc5f387ccf5",
      },
    ],
    edges: [
      { id: "ce1", source: "cbuae-168e1a993b1097aa", target: "cbuae-592f2d863e1ae97e", label: "implements_standards" },
      { id: "ce2", source: "cbuae-592f2d863e1ae97e", target: "cbuae-57b4467c63cc2078", label: "issues_guidance" },
      { id: "ce3", source: "cbuae-168e1a993b1097aa", target: "cbuae-643d78a93eba10d1", label: "amends_capital_floor" },
      { id: "ce4", source: "cbuae-592f2d863e1ae97e", target: "cbuae-0dc87c9bcb065a0f", label: "adds_capital_buffer" },
      { id: "ce5", source: "cbuae-168e1a993b1097aa", target: "cbuae-3eccc027b322311d", label: "transitional_relief" },
      { id: "ce6", source: "cbuae-0dc87c9bcb065a0f", target: "cbuae-e597aa5d1bfb3b67", label: "consolidates_framework" },
      { id: "ce7", source: "cbuae-c55ab6805714e230", target: "cbuae-2a2c8cc5f387ccf5", label: "specifies_governance_rules" },
      { id: "ce8", source: "cbuae-2a2c8cc5f387ccf5", target: "cbuae-5c2dffa881f1e0d9", label: "amends_internal_controls" },
    ],
    sampleDiffs: [],
    keyChange: "Basel III Capital Adequacy regulations, mandatory technical standards, dynamic transitional accounting relief, and corporate governance compliance rules.",
  },
  "Bank of Ghana": {
    name: "Bank of Ghana",
    country: "Ghana",
    badge: "🇬🇭",
    activePillar: "Digital Financial Services & Cyber Risk Norms",
    nodes: [
      {
        id: "bog-dir-2024-02",
        label: "BOG Directive 2024/02",
        subLabel: "Cyber & Information Security Framework",
        ref: "BOG/GOV/SEC/2024/02",
        publishedDate: "05 Feb 2024",
        effectiveDate: "01 Jul 2024",
        badge: "Original",
        badgeColor: "gray",
        kind: "directions",
        versionLabel: "v1",
      },
      {
        id: "bog-dir-2025-08",
        label: "BOG Directive 2025/08",
        subLabel: "Digital Lending & Automated Underwriting",
        ref: "BOG/DFS/DIR/2025/08",
        publishedDate: "14 Aug 2025",
        effectiveDate: "01 Jan 2026",
        badge: "Amendment",
        badgeColor: "blue",
        kind: "amendment",
        versionLabel: "v2",
        parentId: "bog-dir-2024-02",
      },
      {
        id: "bog-md-2026-03",
        label: "BOG Master Directive 2026-03",
        subLabel: "Micro-Credit Staging & Loss Provisioning",
        ref: "BOG/RISK/2026-03",
        publishedDate: "01 Mar 2026",
        effectiveDate: "01 Sep 2026",
        badge: "Further Amendment",
        badgeColor: "green",
        kind: "directions",
        versionLabel: "v3a",
        parentId: "bog-dir-2025-08",
      },
      {
        id: "bog-circ-2026-05",
        label: "BOG Circular No. 2026-05",
        subLabel: "Fairness, Bias Audit & Interest Caps",
        ref: "BOG/CPD/2026-05",
        publishedDate: "20 Jun 2026",
        effectiveDate: "01 Nov 2026",
        badge: "Clarification",
        badgeColor: "purple",
        kind: "clarification",
        versionLabel: "v3b",
        parentId: "bog-dir-2025-08",
      },
    ],
    edges: [
      { id: "be1", source: "bog-dir-2024-02", target: "bog-dir-2025-08", label: "amends" },
      { id: "be2", source: "bog-dir-2025-08", target: "bog-md-2026-03", label: "amends" },
      { id: "be3", source: "bog-dir-2025-08", target: "bog-circ-2026-05", label: "refers_to" },
    ],
    sampleDiffs: [],
    keyChange: "Enforces the Statutory In Duplum interest cap on mobile micro-loans and requires registration of all automated credit engines with BOG FinTech Office.",
  },
  DRA: {
    name: "DRA",
    country: "Demo Regulatory Authority",
    badge: "⚖️",
    activePillar: "Digital Lending & Consumer Protection Directives",
    nodes: [
      {
        id: "dra-dir-2024-01",
        label: "DRA Directive 2024-01",
        subLabel: "Baseline Digital Lending Framework",
        ref: "DRA/DIR/2024/01",
        publishedDate: "10 Jan 2024",
        effectiveDate: "01 Jul 2024",
        badge: "Original",
        badgeColor: "gray",
        kind: "directions",
        versionLabel: "v1.0 (Baseline)",
      },
      {
        id: "dra-dir-2026-01",
        label: "DRA Directive 2026-01 (Mandatory Underwriting Safeguards)",
        subLabel: "Mandatory Human Oversight & Consumer Protection Standards",
        ref: "DRA/DIR/2026/01",
        publishedDate: "15 Jan 2026",
        effectiveDate: "01 Apr 2026",
        badge: "Mandatory In-Force",
        badgeColor: "rose",
        kind: "directions",
        versionLabel: "v2.0 (Mandatory Directive)",
        parentId: "dra-dir-2024-01",
      },
    ],
    edges: [
      { id: "de1", source: "dra-dir-2024-01", target: "dra-dir-2026-01", label: "revises_and_supersedes" },
    ],
    sampleDiffs: [
      {
        sectionRef: "Article 4.1 - Mandatory Human-in-the-Loop Oversight",
        oldPara: "Article 4.1 - Automated Decisioning: Financial entities may deploy automated decision systems for credit eligibility calculations and rejections based on internal risk score thresholds without mandatory manual underwriter concurrence.",
        newPara: "Article 4.1 - Mandatory Human Oversight: All adverse credit decisions and loan rejections generated by automated algorithmic or machine learning models must be reviewed and countersigned by a certified human credit underwriter prior to dispatching rejection notices to consumers. Pure straight-through algorithmic rejection without human oversight is strictly prohibited.",
        diffSummary: "Mandates certified human underwriter review on all algorithmic loan rejections; completely prohibits straight-through automated rejections.",
      },
      {
        sectionRef: "Article 7.2 - Statutory APR Cap & Pricing Matrix",
        oldPara: "Article 7.2 - Pricing & Rates: Lenders shall establish dynamic risk-based interest rates and disclose applicable fees to borrowers prior to contract execution.",
        newPara: "Article 7.2 - Statutory APR Cap: The maximum Annual Percentage Rate (APR) for unsecured retail digital lending products shall not exceed 18.0% per annum, inclusive of all origination, administrative, processing fees, and mandatory levies.",
        diffSummary: "Introduces hard statutory ceiling capping all-in digital loan APR at 18.0% inclusive of all fees.",
      },
      {
        sectionRef: "Article 9.1 - Credit Risk Staging & SICR Threshold",
        oldPara: "Article 9.1 - Asset Classification: Delinquent loans shall be classified under legacy prudential delinquency norms based on 90 days past due (DPD) default.",
        newPara: "Article 9.1 - Credit Risk Staging: Accounts exhibiting overdue repayments of 30 days past due (DPD) or more must transition immediately from Stage 1 to Stage 2 Significant Increase in Credit Risk (SICR), with mandatory lifetime expected credit loss (ECL) provisioning.",
        diffSummary: "Tightens credit impairment staging threshold to 30 DPD (Stage 2 Lifetime ECL) from legacy 90 DPD standard.",
      },
      {
        sectionRef: "Article 12.3 - Model Telemetry & Audit Retention",
        oldPara: "Article 12.3 - Record Keeping: Lenders must maintain credit transaction files and customer communication logs for a period of 3 years.",
        newPara: "Article 12.3 - Model Telemetry & Audit Retention: All applicant scoring attributes, machine learning inference feature vectors, and automated decision timestamps must be preserved in a tamper-proof, immutable audit repository for a mandatory statutory retention period of no less than 7 years.",
        diffSummary: "Extends mandatory audit retention period for ML model features and inference telemetry from 3 years to 7 years in tamper-proof storage.",
      },
    ],
    keyChange: "Enforces mandatory human underwriter oversight on automated loan rejections, statutory 18% APR cap, 30 DPD Stage 2 SICR staging, and 7-year cryptographic audit retention.",
  },
};

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const region = searchParams.get("region") || "RBI";

  const supabase = getSupabase();

  try {
    // 1. Fetch all documents and relations from Supabase
    const [docsRes, relsRes] = await Promise.all([
      supabase.from("reg_documents").select("*"),
      supabase.from("reg_relations").select("*"),
    ]);

    const allDocs = docsRes.data || [];
    const allRels = relsRes.data || [];

    // Helper to determine region of a document
    const getDocRegion = (doc: any): string => {
      // Retailer and institution internal policies are evaluated in the Admin Pipeline DAG
      // and do NOT belong to official public central bank regulatory lineage trees
      if (
        (doc.id && String(doc.id).startsWith("retail-")) ||
        doc.document_type === "Retailer Policy" ||
        doc.document_type === "retailer_policy" ||
        doc.authority === "Retailer" ||
        doc.provenance === "custom-upload" ||
        doc.provenance === "retailer-document"
      ) {
        return "Custom";
      }

      if (doc.authority) {
        const auth = String(doc.authority).toUpperCase();
        if (auth === "SAMA") return "SAMA";
        if (auth === "CBUAE") return "CBUAE";
        if (auth === "RBI") return "RBI";
        if (auth === "CBK" || auth === "BOG" || auth.includes("GHANA")) return "Bank of Ghana";
      }
      if (doc.region) {
        const reg = String(doc.region).toUpperCase();
        if (reg === "KSA") return "SAMA";
        if (reg === "UAE") return "CBUAE";
        if (reg === "INDIA") return "RBI";
        if (reg === "AFRICA" || reg === "GHANA") return "Bank of Ghana";
      }
      try {
        if (doc.parse_quality_json) {
          const parsed = JSON.parse(doc.parse_quality_json);
          if (parsed.regulator) {
            const r = parsed.regulator.toUpperCase();
            if (r.includes("SAMA")) return "SAMA";
            if (r.includes("CBUAE") || r.includes("UAE")) return "CBUAE";
            if (r.includes("GHANA") || r.includes("BOG") || r.includes("CBK")) return "Bank of Ghana";
            if (r.includes("RBI") || r.includes("INDIA")) return "RBI";
            return "Custom";
          }
        }
      } catch {}

      const text = `${doc.title || ""} ${doc.reference_number || ""} ${doc.rbi_ref || ""} ${doc.key || ""}`.toUpperCase();
      if (text.includes("DRA") || text.includes("DEMO REGULATORY") || text.includes("DEMO AUTHORITY")) return "DRA";
      if (text.includes("SAMA") || text.includes("SAUDI")) return "SAMA";
      if (text.includes("CBUAE") || text.includes("EMIRATES") || text.includes("UAE")) return "CBUAE";
      if (text.includes("GHANA") || text.includes("BOG") || text.includes("KENYA") || text.includes("CBK")) return "Bank of Ghana";
      if (text.includes("RBI") || text.includes("DOR") || text.includes("DBR") || text.includes("RESERVE BANK")) return "RBI";
      return "Custom";
    };

    // Group documents by region
    const regionGroups: Record<string, any[]> = {
      DRA: [],
      SAMA: [],
      CBUAE: [],
      RBI: [],
      "Bank of Ghana": [],
      Custom: [],
    };

    allDocs.forEach((doc) => {
      const reg = getDocRegion(doc);
      if (regionGroups[reg]) {
        regionGroups[reg].push(doc);
      } else {
        regionGroups["Custom"].push(doc);
      }
    });

    // Compute region summaries
    const summaries: RegionSummary[] = [
      {
        id: "DRA",
        name: "DRA",
        country: "Demo Regulatory Authority",
        badge: "⚖️",
        docCount: Math.max(regionGroups.DRA?.length || 0, REGION_DEMO_DATA.DRA.nodes.length),
        activePillar: "Digital Lending & Consumer Protection Directives",
      },
      {
        id: "SAMA",
        name: "SAMA",
        country: "Saudi Arabia",
        badge: "🇸🇦",
        docCount: Math.max(regionGroups.SAMA.length, REGION_DEMO_DATA.SAMA.nodes.length),
        activePillar: "Responsible Finance & AI Governance Framework",
      },
      {
        id: "CBUAE",
        name: "CBUAE",
        country: "UAE",
        badge: "🇦🇪",
        docCount: Math.max(regionGroups.CBUAE.length, REGION_DEMO_DATA.CBUAE.nodes.length),
        activePillar: "Capital Adequacy & Corporate Governance Standards",
      },
      {
        id: "RBI",
        name: "RBI",
        country: "India",
        badge: "🇮🇳",
        docCount: Math.max(regionGroups.RBI.length, 4),
        activePillar: "Commercial Bank Asset Classification & ECL Framework",
      },
      {
        id: "Bank of Ghana",
        name: "Bank of Ghana",
        country: "Ghana",
        badge: "🇬🇭",
        docCount: Math.max(regionGroups["Bank of Ghana"].length, REGION_DEMO_DATA["Bank of Ghana"].nodes.length),
        activePillar: "Digital Financial Services & Cyber Risk Norms",
      },
    ];

    if (regionGroups.Custom.length > 0) {
      summaries.push({
        id: "Custom",
        name: "Custom / Uploaded",
        country: "Custom Sources",
        badge: "📁",
        docCount: regionGroups.Custom.length,
        activePillar: "Uploaded Regulatory Circulars",
      });
    }

    // Prepare response for selected region
    let activeNodes: any[] = [];
    let activeEdges: any[] = [];
    let sampleDiffs: any[] = [];
    let keyChange: string = "";
    let activePillar = "";

    const docsInRegion = regionGroups[region] || [];

    // Helper to format date
    const formatDate = (dateStr?: string | null): string => {
      if (!dateStr) return "Oct 2026";
      try {
        const d = new Date(dateStr);
        if (isNaN(d.getTime())) return dateStr;
        return d.toLocaleDateString("en-US", { day: "2-digit", month: "short", year: "numeric" });
      } catch {
        return dateStr;
      }
    };

    // Helper to clean and format title nicely for the DAG card
    const formatNodeLabel = (doc: any): string => {
      let t = doc.title || "Regulatory Circular";
      if (t.length > 72) {
        t = t.slice(0, 69) + "…";
      }
      return t;
    };

    // If we have real documents in Supabase for this region, build the graph dynamically from Supabase!
    if (docsInRegion.length >= 2) {
      // Sort chronologically ascending by publication_date / issued_date / created_at
      const sortedDocs = [...docsInRegion].sort((a, b) => {
        const dateA = a.publication_date || a.issued_date || a.created_at || "";
        const dateB = b.publication_date || b.issued_date || b.created_at || "";
        return dateA.localeCompare(dateB);
      });

      activeNodes = sortedDocs.map((doc, idx) => {
        const isFirst = idx === 0;
        const titleLower = (doc.title || "").toLowerCase();
        const typeLower = (doc.document_type || "").toLowerCase();

        let versionLabel = `v${idx + 1}`;
        if (idx === 0) versionLabel = "v1 (Original)";
        else if (idx === 1) versionLabel = "v2 (Amendment)";
        else if (idx === 2) versionLabel = "v3a (Further Amendment)";
        else if (idx === 3) versionLabel = "v3b (Clarification)";
        else if (idx === 4) versionLabel = "v4 (Revision)";
        else versionLabel = `v${idx + 1}`;

        let badge = "Amendment";
        let badgeColor: "gray" | "blue" | "green" | "purple" | "emerald" = "blue";

        if (isFirst) {
          badge = "Original";
          badgeColor = "gray";
        } else if (titleLower.includes("clarif") || typeLower.includes("clarif") || idx === 3) {
          badge = "Clarification";
          badgeColor = "purple";
        } else if (titleLower.includes("further") || titleLower.includes("second") || idx === 2) {
          badge = "Further Amendment";
          badgeColor = "green";
        } else if (titleLower.includes("guidance") || typeLower.includes("guidance")) {
          badge = "Guidance";
          badgeColor = "emerald";
        } else if (titleLower.includes("standards") || typeLower.includes("standards")) {
          badge = "Standards";
          badgeColor = "blue";
        }

        return {
          id: doc.id,
          label: formatNodeLabel(doc),
          subLabel: doc.document_type || doc.authority || "Regulatory Instrument",
          ref: doc.reference_number || doc.rbi_ref || doc.id,
          publishedDate: formatDate(doc.publication_date || doc.issued_date),
          effectiveDate: doc.effective_date ? formatDate(doc.effective_date) : "In-Force",
          badge,
          badgeColor,
          kind: doc.document_type || "directions",
          versionLabel,
        };
      });

      // Build DAG edges connecting the Supabase documents
      const docIdsSet = new Set(sortedDocs.map((d) => d.id));
      const matchingRels = allRels.filter(
        (r) => docIdsSet.has(r.src_doc_id) && docIdsSet.has(r.target_doc_id)
      );

      activeEdges = matchingRels.map((r) => ({
        id: r.id,
        source: r.target_doc_id, // Predecessor -> Successor
        target: r.src_doc_id,
        label: r.rel_type || "amends",
      }));

      // Connect remaining documents in a multi-hop branching tree
      const hasIncoming = new Set(activeEdges.map((e) => e.target));
      for (let i = 1; i < sortedDocs.length; i++) {
        const currId = sortedDocs[i].id;
        if (!hasIncoming.has(currId)) {
          let parentIndex = i - 1;
          let label = "amends";
          if (i === 3) {
            parentIndex = 1;
            label = "refers_to";
          } else if (i === 5) {
            parentIndex = 2;
            label = "guidance";
          } else if (i === 7) {
            parentIndex = 4;
            label = "standards";
          } else if (i === 9) {
            parentIndex = 6;
            label = "clarification";
          }

          const parentId = sortedDocs[parentIndex].id;
          activeEdges.push({
            id: `edge-${parentId}-${currId}`,
            source: parentId,
            target: currId,
            label,
          });
          hasIncoming.add(currId);
        }
      }

      // Region-specific pillar & dynamic version lineage
      if (region === "CBUAE") {
        activePillar = "Capital Adequacy & Corporate Governance Standards";
        keyChange = "Comprehensive Capital Adequacy regulations (Basel III), dynamic transitional accounting provisions, and mandatory corporate governance frameworks.";

        const cbuaeMetaMap: Record<string, { v: string; badge: string; badgeColor: "gray"|"blue"|"green"|"purple"|"emerald"; parentRef?: string; edgeLabel?: string }> = {
          "CBUAE-REGULATIONS-RE-CAPITAL-ADEQUACY": {
            v: "v1.0 (Base Regulation)",
            badge: "Base Regulation",
            badgeColor: "gray",
          },
          "CBUAE-STANDARDS-CAPITAL-ADEQUACY-BANKS-UAE": {
            v: "v1.0-STD (Mandatory Standards)",
            badge: "Standards",
            badgeColor: "blue",
            parentRef: "CBUAE-REGULATIONS-RE-CAPITAL-ADEQUACY",
            edgeLabel: "implements_standards",
          },
          "CBUAE-GUIDANCE-CAPITAL-ADEQUACY-BANKS-UAE": {
            v: "v1.1-GUI (Regulatory Guidance)",
            badge: "Guidance",
            badgeColor: "emerald",
            parentRef: "CBUAE-STANDARDS-CAPITAL-ADEQUACY-BANKS-UAE",
            edgeLabel: "issues_guidance",
          },
          "CBUAE-MINIMUM-CAPITAL-BANKS-REGULATION": {
            v: "v1.2 (Capital Floor)",
            badge: "Amendment",
            badgeColor: "blue",
            parentRef: "CBUAE-REGULATIONS-RE-CAPITAL-ADEQUACY",
            edgeLabel: "amends_capital_floor",
          },
          "CBUAE-COUNTERCYCLICAL-CAPITAL-BUFFER": {
            v: "v2.0 (Macroprudential Buffer)",
            badge: "Further Amendment",
            badgeColor: "green",
            parentRef: "CBUAE-STANDARDS-CAPITAL-ADEQUACY-BANKS-UAE",
            edgeLabel: "adds_capital_buffer",
          },
          "CBUAE-REGULATION-REGARDING-ACCOUNTING-PROVISIONS-AND-CAPITAL-REQUIREMENTS-TRANSITIONAL": {
            v: "v2.1-TRANS (Transitional Relief)",
            badge: "Clarification",
            badgeColor: "purple",
            parentRef: "CBUAE-REGULATIONS-RE-CAPITAL-ADEQUACY",
            edgeLabel: "transitional_relief",
          },
          "CBUAE-CAPITAL-ADEQUACY": {
            v: "v2.2 (Integrated Framework)",
            badge: "Direction",
            badgeColor: "blue",
            parentRef: "CBUAE-COUNTERCYCLICAL-CAPITAL-BUFFER",
            edgeLabel: "consolidates_framework",
          },
          "CBUAE-CORPORATE-GOVERNANCE-REGULATION-BANKS": {
            v: "Gov-v1.0 (Governance Base)",
            badge: "Base Regulation",
            badgeColor: "gray",
          },
          "CBUAE-CORPORATE-GOVERNANCE-STANDARDS-BANKS": {
            v: "Gov-v1.1 (Governance Standards)",
            badge: "Standards",
            badgeColor: "blue",
            parentRef: "CBUAE-CORPORATE-GOVERNANCE-REGULATION-BANKS",
            edgeLabel: "specifies_governance_rules",
          },
          "CBUAE-GOVERNANCE-INTERNAL-CONTROL-AND-SHAREHOLDING": {
            v: "Gov-v2.0 (Internal Controls)",
            badge: "Further Amendment",
            badgeColor: "green",
            parentRef: "CBUAE-CORPORATE-GOVERNANCE-STANDARDS-BANKS",
            edgeLabel: "amends_internal_controls",
          },
        };

        activeNodes = sortedDocs.map((doc) => {
          const ref = doc.reference_number || "";
          const meta = cbuaeMetaMap[ref] || {
            v: "v_amend",
            badge: "Amendment",
            badgeColor: "blue" as const,
          };

          return {
            id: doc.id,
            label: formatNodeLabel(doc),
            subLabel: doc.document_type || "CBUAE Instrument",
            ref: doc.reference_number || doc.id,
            publishedDate: formatDate(doc.publication_date || doc.issued_date),
            effectiveDate: doc.effective_date ? formatDate(doc.effective_date) : "In-Force",
            badge: meta.badge,
            badgeColor: meta.badgeColor,
            kind: doc.document_type || "regulation",
            versionLabel: meta.v,
          };
        });

        // Link nodes on the basis of their actual predecessor versions and specific regulatory changes
        const docByRef = new Map(sortedDocs.map((d) => [d.reference_number, d.id]));
        activeEdges = [];
        sortedDocs.forEach((doc) => {
          const meta = cbuaeMetaMap[doc.reference_number];
          if (meta?.parentRef && docByRef.has(meta.parentRef)) {
            const parentId = docByRef.get(meta.parentRef)!;
            activeEdges.push({
              id: `edge-${parentId}-${doc.id}`,
              source: parentId,
              target: doc.id,
              label: meta.edgeLabel || "amends",
            });
          }
        });

        sampleDiffs = REGION_DEMO_DATA.CBUAE.sampleDiffs;
      } else if (region === "SAMA") {
        activePillar = "Responsible Finance & AI Governance Framework";
        keyChange = "Mandates AI underwriting explainability, demographic bias testing, and human-in-the-loop oversight across Saudi financial institutions.";
        sampleDiffs = REGION_DEMO_DATA.SAMA.sampleDiffs;
      } else if (region === "RBI") {
        activePillar = "Commercial Bank Asset Classification & ECL Framework";
        keyChange = "Transition from legacy 90-day overdue rule (IRAC) to 3-stage forward-looking Expected Credit Loss (ECL) provisioning and UAPA sanctions enforcement.";
        sampleDiffs = REGION_DEMO_DATA.SAMA.sampleDiffs; // high-fidelity clause diff
      } else if (region === "Bank of Ghana") {
        activePillar = "Digital Financial Services & Cyber Risk Norms";
        keyChange = "Central Bank of Kenya & Ghana mobile nano-lending interest caps, discount overnight window updates, and domestic high-value payment migrations.";
        sampleDiffs = REGION_DEMO_DATA["Bank of Ghana"].sampleDiffs;
      } else {
        activePillar = "Custom Regulatory Framework";
        keyChange = "Custom uploaded regulatory instruments parsed and aligned in Supabase.";
      }
    } else {
      // Seeded fallback demo tree for regions with fewer than 2 documents
      const demo = REGION_DEMO_DATA[region] || REGION_DEMO_DATA.SAMA;
      activeNodes = [...demo.nodes];
      activeEdges = [...demo.edges];
      sampleDiffs = demo.sampleDiffs;
      keyChange = demo.keyChange;
      activePillar = demo.activePillar;
    }

    return NextResponse.json({
      region,
      summaries,
      activePillar,
      nodes: activeNodes,
      edges: activeEdges,
      sampleDiffs,
      keyChange,
      totalDocumentsInRegion: activeNodes.length,
    });
  } catch (err: any) {
    console.error("Sources API error:", err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
