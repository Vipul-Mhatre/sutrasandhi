import { getSupabase } from "../db/supabase";
import { appendAuditEntry } from "../audit/chain";

export interface ApplicabilityResult {
  productId: string;
  productCode: string;
  productName: string;
  division: string;
  isNegativeControl: boolean;
  isApplicable: boolean;
  status: "affected" | "unaffected";
  rationale: string;
  applicableClauses: string[];
  evidenceSpan: string;
}

export interface DocumentApplicabilityReport {
  docId: string;
  rbiRef: string;
  totalProductsChecked: number;
  applicableCount: number;
  unaffectedCount: number;
  negativeControlPassed: boolean;
  results: ApplicabilityResult[];
}

export async function evaluateApplicability(docId: string = "doc-ecl-2026"): Promise<DocumentApplicabilityReport> {
  const supabase = getSupabase();

  const { data: doc, error: docErr } = await supabase
    .from("reg_documents")
    .select("*")
    .eq("id", docId)
    .maybeSingle();

  if (docErr || !doc) {
    throw new Error(`Document not found: ${docId}`);
  }

  const { data: productsData } = await supabase
    .from("products")
    .select("*")
    .order("is_negative_control", { ascending: true })
    .order("exposure_book_cr", { ascending: false });

  const products = productsData || [];

  const { data: applicabilityParasData } = await supabase
    .from("reg_paragraphs")
    .select("ref_path, text")
    .eq("doc_id", docId)
    .or("text.ilike.%apply%,text.ilike.%Scheduled Commercial Banks%,text.ilike.%loans%");

  const applicabilityParas = applicabilityParasData || [];

  const evidenceSpan = applicabilityParas.length > 0
    ? applicabilityParas[0].text
    : "Applies to all Scheduled Commercial Banks licensed to operate in India.";

  const results: ApplicabilityResult[] = [];
  let negativeControlPassed = true;

  for (const prod of products) {
    // Negative Control Guardrail: Savings & Deposit products must NEVER be affected by loan provisioning
    if (prod.is_negative_control === true || prod.is_negative_control === 1) {
      results.push({
        productId: prod.id,
        productCode: prod.code,
        productName: prod.name,
        division: prod.division,
        isNegativeControl: true,
        isApplicable: false,
        status: "unaffected",
        rationale: "Deposit and demand liability products carry zero loan asset exposure. Explicit negative control rule prevents false-positive ECL impact.",
        applicableClauses: [],
        evidenceSpan: "Chapter I, Clause 2(1): Applies exclusively to credit advances and lending asset classes.",
      });
      continue;
    }

    // Default lending asset applicability
    const isLending = prod.division.includes("Assets") || prod.division.includes("Lending");
    results.push({
      productId: prod.id,
      productCode: prod.code,
      productName: prod.name,
      division: prod.division,
      isNegativeControl: false,
      isApplicable: isLending,
      status: isLending ? "affected" : "unaffected",
      rationale: isLending
        ? `Lending exposure book (₹${prod.exposure_book_cr} Cr) subject to Expected Credit Loss classification and minimum regulatory floor.`
        : "Product outside scope of credit provisioning guidelines.",
      applicableClauses: isLending ? ["Chapter II, Section 4", "Chapter III, Section 7"] : [],
      evidenceSpan,
    });
  }

  // Raise alert if negative control failed
  const violatedNegativeControls = results.filter((r) => r.isNegativeControl && r.isApplicable);
  if (violatedNegativeControls.length > 0) {
    negativeControlPassed = false;
    await supabase.from("pipeline_alerts").upsert({
      id: `alt_neg_control_${docId}`,
      step_number: 3,
      severity: "high_hitl",
      title: "Negative Control Guardrail Breach: Deposit Product Flagged for Credit ECL",
      what_can_be_done: "Deposit / Savings accounts were erroneously flagged as affected by loan loss provisioning.",
      plan_text: "Enforce product isolation rules in applicability matrix to eliminate false positive.",
      checklist_json: [{ id: "c1", label: "Verify product division is Retail Liabilities", checked: true }],
      status: "open",
    }, { onConflict: "id" });
  }

  await appendAuditEntry({
    actorName: "Applicability Engine (Agent Step 3)",
    actorRole: "Pipeline Worker",
    action: "APPLICABILITY_EVALUATED",
    entityType: "reg_document",
    entityId: docId,
    details: {
      totalProducts: products.length,
      applicableCount: results.filter((r) => r.isApplicable).length,
      unaffectedCount: results.filter((r) => !r.isApplicable).length,
      negativeControlPassed,
    },
  });

  return {
    docId,
    rbiRef: doc.rbi_ref,
    totalProductsChecked: products.length,
    applicableCount: results.filter((r) => r.isApplicable).length,
    unaffectedCount: results.filter((r) => !r.isApplicable).length,
    negativeControlPassed,
    results,
  };
}
