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
    sampleDiffs: [
      {
        id: "diff-sama-1",
        sectionRef: "4. Use of AI in Credit Decisioning",
        oldPara: "Licensed financial institutions may utilize statistical scorecards for credit scoring, provided underlying rules are documented and reviewed biennially by the risk function.",
        newPara: "Licensed financial institutions using Artificial Intelligence or Machine Learning algorithms for credit decisioning shall maintain human-in-the-loop oversight, full model explainability, bias testing across protected demographic classes, and quarterly validation reports submitted to SAMA.",
        diffSummary: "Mandates human-in-the-loop oversight, bias testing, explainability, and quarterly reporting for AI underwriting.",
      },
      {
        id: "diff-sama-2",
        sectionRef: "6. Disclosure & Consumer Recourse",
        oldPara: "Customers declined credit shall be notified in writing within 14 business days with generic risk score indicators.",
        newPara: "Where automated AI underwriting leads to adverse credit action, the institution must provide the consumer with key adverse factors and clear explanation of decisive variables within 5 business days.",
        diffSummary: "Shortens adverse action disclosure window to 5 days with mandatory decisive factor disclosure.",
      },
    ],
    keyChange: "Introduces mandatory model explainability, quarterly bias audits, and explicit adverse-action disclosures for all automated credit decisioning models.",
  },
  CBUAE: {
    name: "CBUAE",
    country: "UAE",
    badge: "🇦🇪",
    activePillar: "Retail Lending Standards & Consumer Protection",
    nodes: [
      {
        id: "cbuae-notice-2024-88",
        label: "CBUAE Notice No. 2024-88",
        subLabel: "Retail Lending Risk Norms",
        ref: "CBUAE/BSD/2024-88",
        publishedDate: "12 Mar 2024",
        effectiveDate: "01 Sep 2024",
        badge: "Original",
        badgeColor: "gray",
        kind: "directions",
        versionLabel: "v1",
      },
      {
        id: "cbuae-std-2025-04",
        label: "CBUAE Standards 2025-04",
        subLabel: "Digital Onboarding & Automated Credit Checks",
        ref: "CBUAE/CON/2025-04",
        publishedDate: "18 May 2025",
        effectiveDate: "01 Dec 2025",
        badge: "Amendment",
        badgeColor: "blue",
        kind: "amendment",
        versionLabel: "v2",
        parentId: "cbuae-notice-2024-88",
      },
      {
        id: "cbuae-reg-2026-02",
        label: "CBUAE Regulatory Framework 2026-02",
        subLabel: "Prudential Risk in Algorithmic Credit",
        ref: "CBUAE/RISK/2026-02",
        publishedDate: "15 Jan 2026",
        effectiveDate: "01 Jun 2026",
        badge: "Further Amendment",
        badgeColor: "green",
        kind: "directions",
        versionLabel: "v3a",
        parentId: "cbuae-std-2025-04",
      },
      {
        id: "cbuae-circ-2026-11",
        label: "CBUAE Circular No. 2026-11",
        subLabel: "Third-Party FinTech Model Scrutiny",
        ref: "CBUAE/FIN/2026-11",
        publishedDate: "01 Aug 2026",
        effectiveDate: "01 Oct 2026",
        badge: "Clarification",
        badgeColor: "purple",
        kind: "clarification",
        versionLabel: "v3b",
        parentId: "cbuae-std-2025-04",
      },
    ],
    edges: [
      { id: "ce1", source: "cbuae-notice-2024-88", target: "cbuae-std-2025-04", label: "amends" },
      { id: "ce2", source: "cbuae-std-2025-04", target: "cbuae-reg-2026-02", label: "amends" },
      { id: "ce3", source: "cbuae-std-2025-04", target: "cbuae-circ-2026-11", label: "refers_to" },
    ],
    sampleDiffs: [
      {
        id: "diff-cbuae-1",
        sectionRef: "3. Maximum Debt Burden Ratio (DBR)",
        oldPara: "The Debt Burden Ratio (DBR) for individual borrowers shall not exceed 50% of the customer's gross verified monthly income.",
        newPara: "The Debt Burden Ratio (DBR) for individual retail borrowers shall not exceed 50% of verified net salary. Where automated fintech aggregation is utilized, income verification must include dynamic Open Finance API verification rather than scanned PDF statements.",
        diffSummary: "Requires real-time Open Finance API verification for algorithmic income validation in DBR calculations.",
      },
      {
        id: "diff-cbuae-2",
        sectionRef: "7. Third-Party Algorithmic Scoring",
        oldPara: "Banks may contract licensed credit bureaus for credit score assessments.",
        newPara: "Banks engaging third-party fintech or vendor credit scoring engines remain solely accountable for model governance, cybersecurity vulnerability assessments, and UAE data residency compliance.",
        diffSummary: "Prohibits offloading model liability; establishes strict UAE data residency for credit telemetry.",
      },
    ],
    keyChange: "Enforces strict UAE domestic data residency and real-time Open Finance API income verification for algorithmic retail underwriting.",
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
    sampleDiffs: [
      {
        id: "diff-bog-1",
        sectionRef: "2. Mobile Nano-Lending Interest & Fees",
        oldPara: "Lending institutions shall publish total cost of credit including nominal fees prominently in customer contracts.",
        newPara: "All digital credit products delivered via mobile telecom USSD or mobile applications shall compute Annual Percentage Rate (APR) transparently, with cumulative default penalty fees capped at no more than 100% of outstanding principal (Statutory In Duplum Rule).",
        diffSummary: "Mandates statutory In Duplum cap on mobile nano-loans and transparent APR disclosure on USSD channels.",
      },
      {
        id: "diff-bog-2",
        sectionRef: "5. Automated Credit Decisioning Governance",
        oldPara: "Regulated entities may automate risk appraisal subject to annual internal audit checks.",
        newPara: "Algorithmic underwriting systems must be audited semiannually for predatory bias against rural informal sector borrowers and registered with the Bank of Ghana FinTech Office.",
        diffSummary: "Semiannual bias audits and mandatory registration with the Bank of Ghana FinTech Office.",
      },
    ],
    keyChange: "Enforces the Statutory In Duplum interest cap on mobile micro-loans and requires registration of all automated credit engines with BOG FinTech Office.",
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
      if (text.includes("SAMA") || text.includes("SAUDI")) return "SAMA";
      if (text.includes("CBUAE") || text.includes("EMIRATES") || text.includes("UAE")) return "CBUAE";
      if (text.includes("GHANA") || text.includes("BOG") || text.includes("KENYA") || text.includes("CBK")) return "Bank of Ghana";
      if (text.includes("RBI") || text.includes("DOR") || text.includes("DBR") || text.includes("RESERVE BANK")) return "RBI";
      if (doc.provenance === "custom-upload") return "Custom";
      return "RBI";
    };

    // Group documents by region
    const regionGroups: Record<string, any[]> = {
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
        activePillar: "Retail Lending Standards & Consumer Protection",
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

    if (region === "RBI") {
      // Authentic RBI instruments structured in the v1 -> v2 -> (v3a, v3b) hierarchy
      activeNodes = [
        {
          id: "doc-irac-2025",
          label: "RBI Circular No. 2025-26/83",
          subLabel: "Income Recognition, Asset Classification & Provisioning",
          ref: "DOR.STR.REC.83./21.04.048/2025-26",
          publishedDate: "28 Nov 2025",
          effectiveDate: "28 Nov 2025",
          badge: "Original",
          badgeColor: "gray",
          kind: "directions",
          versionLabel: "v1",
        },
        {
          id: "doc-ecl-2026",
          label: "RBI Master Direction No. 2026-27/36",
          subLabel: "Asset Classification, Provisioning & ECL Framework",
          ref: "RBI/DOR/2026-27/36",
          publishedDate: "27 Apr 2026",
          effectiveDate: "01 Apr 2027",
          badge: "Amendment",
          badgeColor: "blue",
          kind: "directions",
          versionLabel: "v2",
          parentId: "doc-irac-2025",
        },
        {
          id: "doc-amend-credit-risk-2026",
          label: "RBI Circular No. 2026-27/21",
          subLabel: "Credit Risk Management Second Amendment",
          ref: "DOR.CRE.REC.21/21.04.048/2026-27",
          publishedDate: "27 Apr 2026",
          effectiveDate: "01 Apr 2027",
          badge: "Further Amendment",
          badgeColor: "green",
          kind: "clarification",
          versionLabel: "v3a",
          parentId: "doc-ecl-2026",
        },
        {
          id: "doc-ecl-draft-2025",
          label: "RBI Draft Directions 2025",
          subLabel: "Expected Credit Loss Framework for Commercial Banks",
          ref: "RBI/2025-26/DRAFT-ECL",
          publishedDate: "27 Oct 2025",
          effectiveDate: "Draft",
          badge: "Clarification",
          badgeColor: "purple",
          kind: "draft",
          versionLabel: "v3b",
          parentId: "doc-ecl-2026",
        },
      ];

      activeEdges = [
        { id: "rbi-e1", source: "doc-irac-2025", target: "doc-ecl-2026", label: "repeals & replaces" },
        { id: "rbi-e2", source: "doc-ecl-2026", target: "doc-amend-credit-risk-2026", label: "amends" },
        { id: "rbi-e3", source: "doc-ecl-2026", target: "doc-ecl-draft-2025", label: "refers_to" },
      ];

      keyChange =
        "Transition from legacy 90-day overdue rule (IRAC) to 3-stage forward-looking Expected Credit Loss (ECL) provisioning with mandatory 1-year transition matrix.";
      activePillar = "IRAC & Expected Credit Loss (ECL) Framework";

      // If custom uploaded documents exist for RBI, append them as child branches
      const customRbiDocs = docsInRegion.filter(
        (d) => !["doc-irac-2025", "doc-ecl-draft-2025", "doc-ecl-2026", "doc-amend-credit-risk-2026"].includes(d.id) &&
               d.provenance === "custom-upload"
      );
      customRbiDocs.forEach((cd) => {
        activeNodes.push({
          id: cd.id,
          label: cd.title,
          subLabel: cd.rbi_ref,
          ref: cd.rbi_ref,
          publishedDate: cd.issued_date,
          effectiveDate: cd.effective_date,
          badge: cd.version_label || "Uploaded",
          badgeColor: "emerald",
          kind: cd.kind,
          versionLabel: cd.version_label,
        });
        activeEdges.push({
          id: `edge-custom-${cd.id}`,
          source: "doc-ecl-2026",
          target: cd.id,
          label: "amends",
        });
      });
    } else {
      // Seeded high-fidelity demo tree for SAMA, CBUAE, Bank of Ghana, or Custom
      const demo = REGION_DEMO_DATA[region] || REGION_DEMO_DATA.SAMA;
      activeNodes = [...demo.nodes];
      activeEdges = [...demo.edges];
      sampleDiffs = demo.sampleDiffs;
      keyChange = demo.keyChange;
      activePillar = demo.activePillar;

      // If any custom uploaded documents exist for this region, append them into the tree
      const customRegionDocs = docsInRegion.filter((d) => d.provenance === "custom-upload");
      customRegionDocs.forEach((cd) => {
        activeNodes.push({
          id: cd.id,
          label: cd.title,
          subLabel: cd.rbi_ref,
          ref: cd.rbi_ref,
          publishedDate: cd.issued_date,
          effectiveDate: cd.effective_date,
          badge: cd.version_label || "Uploaded",
          badgeColor: "emerald",
          kind: cd.kind,
          versionLabel: cd.version_label,
        });
        if (activeNodes.length > 1) {
          activeEdges.push({
            id: `edge-custom-${cd.id}`,
            source: activeNodes[activeNodes.length - 2].id,
            target: cd.id,
            label: "amends",
          });
        }
      });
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
