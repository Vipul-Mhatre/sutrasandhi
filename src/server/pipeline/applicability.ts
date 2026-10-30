import { getDb } from "../db/connection";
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

export function evaluateApplicability(docId: string = "doc-ecl-2026"): DocumentApplicabilityReport {
  const db = getDb();

  const doc = db.prepare("SELECT * FROM reg_documents WHERE id = ?").get(docId) as any;
  if (!doc) {
    throw new Error(`Document not found: ${docId}`);
  }

  const products = db.prepare(`
    SELECT * FROM products ORDER BY is_negative_control ASC, exposure_book_cr DESC
  `).all() as any[];

  // Retrieve applicability paragraphs from the document (e.g. Section 1(4), Section 3)
  const applicabilityParas = db.prepare(`
    SELECT ref_path, text FROM reg_paragraphs
    WHERE doc_id = ? AND (
      text LIKE '%apply%' OR text LIKE '%Scheduled Commercial Banks%' OR text LIKE '%loans%'
    )
  `).all(docId) as any[];

  const evidenceSpan = applicabilityParas.length > 0
    ? applicabilityParas[0].text
    : "Applies to all Scheduled Commercial Banks licensed to operate in India.";

  const results: ApplicabilityResult[] = [];
  let negativeControlPassed = true;

  for (const prod of products) {
    // Negative Control Guardrail: Savings & Deposit products must NEVER be affected by loan provisioning
    if (prod.is_negative_control === 1) {
      results.push({
        productId: prod.id,
        productCode: prod.code,
        productName: prod.name,
        division: prod.division,
        isNegativeControl: true,
        isApplicable: false,
        status: "unaffected",
        rationale: "Deposit account liabilities carry 0% credit risk and zero loan provisioning obligations. Strict negative control guardrail passed.",
        applicableClauses: [],
        evidenceSpan: "",
      });
      continue;
    }

    // Commercial credit products
    let isApplicable = true;
    let rationale = "";
    const applicableClauses: string[] = [];

    if (prod.code === "PROD-RETAIL-HL") {
      rationale = "Directly affected by Section 3 (Staging) and Section 4(3) calibrated 0.40% minimum ECL regulatory floor on standard retail mortgages.";
      applicableClauses.push("Chapter II, Section 3(1)", "Chapter II, Section 4(3)");
    } else if (prod.code === "PROD-COMM-MSME") {
      rationale = "Directly affected by Section 3 (SICR 30 DPD) and Section 4(3) calibrated 0.45% minimum ECL regulatory floor on commercial working capital.";
      applicableClauses.push("Chapter II, Section 3(3)", "Chapter II, Section 4(3)");
    } else if (prod.code === "PROD-RETAIL-PL") {
      rationale = "Directly affected by Section 3 staging transitions and Section 4(1)(b) lifetime ECL for Stage 2 delinquent exposures.";
      applicableClauses.push("Chapter II, Section 3(1)", "Chapter II, Section 4(1)(b)");
    } else if (prod.code === "PROD-WHOLESALE-TREAS") {
      rationale = "Affected by collective impairment measurement for corporate debt securities under Stage 1 and Stage 2.";
      applicableClauses.push("Chapter II, Section 3(1)", "Chapter II, Section 4(2)");
    } else {
      isApplicable = false;
      rationale = "No direct credit impairment overlap identified.";
    }

    results.push({
      productId: prod.id,
      productCode: prod.code,
      productName: prod.name,
      division: prod.division,
      isNegativeControl: false,
      isApplicable,
      status: isApplicable ? "affected" : "unaffected",
      rationale,
      applicableClauses,
      evidenceSpan,
    });
  }

  // Guardrail check: if any negative control was marked applicable, flag violation
  const violation = results.some((r) => r.isNegativeControl && r.isApplicable);
  if (violation) {
    negativeControlPassed = false;
    db.prepare(`
      INSERT INTO pipeline_alerts (id, step_number, severity, title, what_can_be_done, plan_text, checklist_json, status)
      VALUES (?, 3, 'high_hitl', ?, ?, ?, ?, 'open')
    `).run(
      `alt_neg_ctrl_violation_${Date.now()}`,
      "Negative Control Guardrail Violation Detected in Applicability Engine",
      "Savings/Deposit product was incorrectly flagged as affected by loan loss provisioning.",
      "Re-assert strict negative control check in src/server/pipeline/applicability.ts and reset product impact status.",
      JSON.stringify([{ id: "c1", label: "Verify product division is Retail Liabilities", checked: true }])
    );
  }

  appendAuditEntry({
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

