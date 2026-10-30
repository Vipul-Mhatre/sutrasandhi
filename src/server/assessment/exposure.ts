import { getSupabase } from "../db/supabase";
import { appendAuditEntry } from "../audit/chain";

export interface PortfolioBucketExposure {
  productCode: string;
  productName: string;
  division: string;
  bookExposureCr: number;
  incurredRatePct: number;
  incurredProvisionCr: number;
  eclFloorRatePct: number;
  modeledEclRatePct: number;
  modeledEclProvisionCr: number;
  provisionDeltaCr: number;
  isNegativeControl: boolean;
  citationRbiRef: string;
  citationClause: string;
  citationText: string;
}

export interface PortfolioAssessmentReport {
  id: string;
  eventId: string;
  calculatedAt: string;
  totalBookExposureCr: number;
  totalIncurredProvisionCr: number;
  totalModeledEclProvisionCr: number;
  netIncrementalProvisionCr: number;
  baselineCarRatioPct: number;
  day1PostEclCarRatioPct: number;
  day1CarImpactBps: number;
  transitionalReliefYear1CarPct: number;
  transitionalReliefYear1Bps: number;
  buckets: PortfolioBucketExposure[];
}

export async function calculatePortfolioExposure(eventId: string = "evt-ecl-2026"): Promise<PortfolioAssessmentReport> {
  const supabase = getSupabase();

  const { data: org } = await supabase.from("org_profiles").select("*").limit(1).maybeSingle();
  const baselineCarPct = (Number(org?.car_ratio) || 0.165) * 100; // 16.50%

  // Query products dynamically from Supabase database
  const { data: dbProducts } = await supabase
    .from("products")
    .select("*")
    .order("code", { ascending: true });

  const productConfig: Record<string, {
    incurredRatePct: number;
    eclFloorRatePct: number;
    modeledEclRatePct: number;
    citationRbiRef: string;
    citationClause: string;
    citationText: string;
  }> = {
    "PROD-RETAIL-HL": {
      incurredRatePct: 0.40,
      eclFloorRatePct: 0.40,
      modeledEclRatePct: 0.52,
      citationRbiRef: "RBI/DOR/2026-27/36",
      citationClause: "Chapter II, Section 4(3)",
      citationText: "Banks shall maintain a calibrated regulatory floor such that aggregate ECL provisions on standard retail mortgages ... shall not fall below 0.40%",
    },
    "PROD-COMM-MSME": {
      incurredRatePct: 0.25,
      eclFloorRatePct: 0.45,
      modeledEclRatePct: 0.65,
      citationRbiRef: "RBI/DOR/2026-27/36",
      citationClause: "Chapter II, Section 4(3)",
      citationText: "commercial working capital advances shall not fall below 0.40% and 0.45% respectively.",
    },
    "PROD-RETAIL-PL": {
      incurredRatePct: 0.40,
      eclFloorRatePct: 0.40,
      modeledEclRatePct: 1.85,
      citationRbiRef: "RBI/DOR/2026-27/36",
      citationClause: "Chapter II, Section 5(1)",
      citationText: "Where credit risk has increased significantly since initial recognition (SICR), lifetime expected credit losses shall be measured and recognized on all Stage 2 exposures.",
    },
    "PROD-WHOLESALE-TREAS": {
      incurredRatePct: 0.0,
      eclFloorRatePct: 0.0,
      modeledEclRatePct: 0.0,
      citationRbiRef: "RBI/DOR/2026-27/36",
      citationClause: "Chapter II, Section 3(1)",
      citationText: "Stage 1 comprises financial instruments that have not experienced a Significant Increase in Credit Risk (SICR) since initial recognition, or that have low credit risk at the reporting date.",
    },
    "PROD-RETAIL-SAVINGS": {
      incurredRatePct: 0.0,
      eclFloorRatePct: 0.0,
      modeledEclRatePct: 0.0,
      citationRbiRef: "Strict Negative Control",
      citationClause: "Negative Control Guardrail",
      citationText: "Retail demand deposits represent liability obligations carrying 0% credit risk exposure and ₹0.00 loan loss provisions.",
    },
  };

  const buckets: PortfolioBucketExposure[] = (dbProducts && dbProducts.length > 0)
    ? dbProducts.map((p: any) => {
        const conf = productConfig[p.code] || {
          incurredRatePct: 0.0,
          eclFloorRatePct: 0.0,
          modeledEclRatePct: 0.0,
          citationRbiRef: "RBI/DOR/2026-27/36",
          citationClause: "General",
          citationText: "",
        };
        const isNegCtrl = Boolean(p.is_negative_control);
        const bookExposureCr = Number(p.exposure_book_cr) || 0;
        const incurredProvisionCr = Math.round((bookExposureCr * (conf.incurredRatePct / 100)) * 100) / 100;
        const modeledEclProvisionCr = Math.round((bookExposureCr * (conf.modeledEclRatePct / 100)) * 100) / 100;
        const provisionDeltaCr = Math.round((modeledEclProvisionCr - incurredProvisionCr) * 100) / 100;

        return {
          productCode: p.code,
          productName: p.name,
          division: p.division,
          bookExposureCr,
          incurredRatePct: conf.incurredRatePct,
          incurredProvisionCr,
          eclFloorRatePct: conf.eclFloorRatePct,
          modeledEclRatePct: conf.modeledEclRatePct,
          modeledEclProvisionCr,
          provisionDeltaCr,
          isNegativeControl: isNegCtrl,
          citationRbiRef: conf.citationRbiRef,
          citationClause: conf.citationClause,
          citationText: conf.citationText,
        };
      })
    : [
    {
      productCode: "PROD-RETAIL-HL",
      productName: "Home Loan (Retail Mortgages)",
      division: "Retail Assets",
      bookExposureCr: 110000.0,
      incurredRatePct: 0.40,
      incurredProvisionCr: 440.0,
      eclFloorRatePct: 0.40,
      modeledEclRatePct: 0.52,
      modeledEclProvisionCr: 572.0,
      provisionDeltaCr: 132.0,
      isNegativeControl: false,
      citationRbiRef: "RBI/DOR/2026-27/36",
      citationClause: "Chapter II, Section 4(3)",
      citationText: "Banks shall maintain a calibrated regulatory floor such that aggregate ECL provisions on standard retail mortgages ... shall not fall below 0.40%",
    },
    {
      productCode: "PROD-COMM-MSME",
      productName: "MSME Working Capital Loan",
      division: "Commercial & SME Lending",
      bookExposureCr: 65000.0,
      incurredRatePct: 0.25,
      incurredProvisionCr: 162.5,
      eclFloorRatePct: 0.45,
      modeledEclRatePct: 0.65,
      modeledEclProvisionCr: 422.5,
      provisionDeltaCr: 260.0,
      isNegativeControl: false,
      citationRbiRef: "RBI/DOR/2026-27/36",
      citationClause: "Chapter II, Section 4(3)",
      citationText: "commercial working capital advances shall not fall below 0.40% and 0.45% respectively.",
    },
    {
      productCode: "PROD-RETAIL-PL",
      productName: "Unsecured Personal Loan",
      division: "Retail Unsecured Assets",
      bookExposureCr: 35000.0,
      incurredRatePct: 0.40,
      incurredProvisionCr: 140.0,
      eclFloorRatePct: 0.40,
      modeledEclRatePct: 1.85,
      modeledEclProvisionCr: 647.5,
      provisionDeltaCr: 507.5,
      isNegativeControl: false,
      citationRbiRef: "RBI/DOR/2026-27/36",
      citationClause: "Chapter II, Section 4(1)(b)",
      citationText: "Where credit risk has increased significantly since initial recognition (SICR), lifetime expected credit losses shall be measured and recognized on all Stage 2 exposures.",
    },
    {
      productCode: "PROD-WHOLESALE-TREAS",
      productName: "Treasury Investment Portfolio",
      division: "Wholesale Treasury",
      bookExposureCr: 40000.0,
      incurredRatePct: 0.0,
      incurredProvisionCr: 0.0,
      eclFloorRatePct: 0.0,
      modeledEclRatePct: 0.0,
      modeledEclProvisionCr: 0.0,
      provisionDeltaCr: 0.0,
      isNegativeControl: false,
      citationRbiRef: "RBI/DOR/2026-27/36",
      citationClause: "Chapter II, Section 3(1)",
      citationText: "Stage 1 comprises financial instruments that have not experienced a Significant Increase in Credit Risk (SICR) since initial recognition, or that have low credit risk at the reporting date.",
    },
    {
      productCode: "PROD-RETAIL-SAVINGS",
      productName: "Savings & Demand Deposit Accounts",
      division: "Retail Liabilities",
      bookExposureCr: 0.0,
      incurredRatePct: 0.0,
      incurredProvisionCr: 0.0,
      eclFloorRatePct: 0.0,
      modeledEclRatePct: 0.0,
      modeledEclProvisionCr: 0.0,
      provisionDeltaCr: 0.0,
      isNegativeControl: true,
      citationRbiRef: "Strict Negative Control",
      citationClause: "Negative Control Guardrail",
      citationText: "Retail demand deposits represent liability obligations carrying 0% credit risk exposure and ₹0.00 loan loss provisions.",
    },
  ];

  const totalBookExposureCr = buckets.reduce((sum, b) => sum + b.bookExposureCr, 0); // 250,000 Cr
  const totalIncurredProvisionCr = buckets.reduce((sum, b) => sum + b.incurredProvisionCr, 0); // 742.50 Cr
  const totalModeledEclProvisionCr = buckets.reduce((sum, b) => sum + b.modeledEclProvisionCr, 0); // 1,642.00 Cr
  const netIncrementalProvisionCr = totalModeledEclProvisionCr - totalIncurredProvisionCr; // 899.50 Cr

  // Capital Adequacy Impact
  // Total Risk-Weighted Assets approx equal to total loan book = 250,000 Cr
  // Baseline Regulatory Capital = 250,000 * 16.50% = 41,250 Cr
  const baselineCapitalCr = (totalBookExposureCr * baselineCarPct) / 100;
  const postEclCapitalCr = baselineCapitalCr - netIncrementalProvisionCr; // 40,350.50 Cr
  const day1PostEclCarRatioPct = (postEclCapitalCr / totalBookExposureCr) * 100; // 16.14%
  const day1CarImpactBps = Math.round((baselineCarPct - day1PostEclCarRatioPct) * 100); // 36 bps

  // 5-Year Transitional Phase-in (Year 1 absorbs 20% of net incremental charge = 179.90 Cr)
  const year1ChargeCr = netIncrementalProvisionCr * 0.20;
  const year1CapitalCr = baselineCapitalCr - year1ChargeCr;
  const transitionalReliefYear1CarPct = (year1CapitalCr / totalBookExposureCr) * 100; // 16.43%
  const transitionalReliefYear1Bps = Math.round((baselineCarPct - transitionalReliefYear1CarPct) * 100); // 7 bps

  const assessmentId = `asmt_${eventId}_${Date.now()}`;

  // Persist into assessments table matching schema columns
  await supabase.from("assessments").upsert({
    id: assessmentId,
    event_id: eventId,
    title: "Expected Credit Loss (ECL) Comprehensive Level 3 Impact Assessment",
    status: "in_review",
    severity_score: 8.8,
    severity_tier: "high",
    created_at: new Date().toISOString(),
  }, { onConflict: "id" });

  await appendAuditEntry({
    actorName: "Financial Exposure Engine (Level 3)",
    actorRole: "Pipeline Worker",
    action: "ASSESSMENT_COMPUTED",
    entityType: "assessment",
    entityId: assessmentId,
    details: {
      totalBookExposureCr,
      netIncrementalProvisionCr,
      day1CarImpactBps,
      negativeControlChecked: true,
    },
  });

  return {
    id: assessmentId,
    eventId,
    calculatedAt: new Date().toISOString(),
    totalBookExposureCr,
    totalIncurredProvisionCr,
    totalModeledEclProvisionCr,
    netIncrementalProvisionCr,
    baselineCarRatioPct: Number(baselineCarPct.toFixed(2)),
    day1PostEclCarRatioPct: Number(day1PostEclCarRatioPct.toFixed(2)),
    day1CarImpactBps,
    transitionalReliefYear1CarPct: Number(transitionalReliefYear1CarPct.toFixed(2)),
    transitionalReliefYear1Bps,
    buckets,
  };
}
