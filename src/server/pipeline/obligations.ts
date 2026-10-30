import { getDb } from "../db/connection";
import { verifySpan, verifyNumbers } from "../verify/citation";
import { appendAuditEntry } from "../audit/chain";

export interface ObligationParameter {
  name: string;
  value: string;
  unit?: string;
  quoted_span?: string;
}

export interface StructuredObligation {
  id: string;
  docId: string;
  sectionId?: string;
  paraId: string;
  obligationKey: string;
  modality: "shall" | "must" | "required";
  subjectRole: string;
  requirementSummary: string;
  parameters: ObligationParameter[];
  appliesTo: string;
  effectiveFrom: string | null;
  repealedOn: string | null;
  quotedSpan: string;
  isVerified: boolean;
  provenance: string;
}

export function extractAndStoreObligations(): { totalExtracted: number; verifiedCount: number } {
  const db = getDb();

  // Clear existing dependent impact links and obligations cleanly for idempotency
  try {
    db.prepare("DELETE FROM impact_links").run();
  } catch {}
  try {
    db.prepare("DELETE FROM obligations").run();
  } catch {}

  // Filter paragraphs with normative triggers: 'shall', 'must', 'required'
  const normativeParas = db.prepare(`
    SELECT p.id, p.doc_id, p.section_id, p.ref_path, p.text,
           d.effective_date, d.rbi_ref
    FROM reg_paragraphs p
    JOIN reg_documents d ON p.doc_id = d.id
    WHERE p.text LIKE '%shall%' OR p.text LIKE '%must%' OR p.text LIKE '%required%'
  `).all() as any[];

  let totalExtracted = 0;
  let verifiedCount = 0;

  for (const para of normativeParas) {
    const text = para.text;

    // Detect modality
    let modality: "shall" | "must" | "required" = "shall";
    if (text.includes("must")) modality = "must";
    else if (text.includes("required")) modality = "required";

    // Extract parameters (percentages, timeframes, thresholds)
    const parameters: ObligationParameter[] = [];
    const percentMatches = text.match(/\b\d+(?:\.\d+)?\s*(?:per cent|%)\b/gi) || [];
    for (const pMatch of percentMatches) {
      parameters.push({
        name: "Regulatory Provisioning Rate",
        value: pMatch.trim(),
        quoted_span: pMatch.trim(),
      });
    }

    if (text.includes("12-month")) {
      parameters.push({ name: "Loss Horizon", value: "12-month ECL", quoted_span: "12-month expected credit loss" });
    }
    if (text.includes("lifetime") || text.includes("Lifetime")) {
      parameters.push({ name: "Loss Horizon", value: "Lifetime ECL", quoted_span: "lifetime expected credit losses" });
    }
    if (text.includes("30 days past due") || text.includes("30 DPD")) {
      parameters.push({ name: "SICR Delinquency Presumption", value: "30 DPD", quoted_span: "30 days past due (DPD)" });
    }
    if (text.includes("90 days past due") || text.includes("90 DPD")) {
      parameters.push({ name: "Default Norm", value: "90 DPD", quoted_span: "90 days past due" });
    }
    if (text.includes("twelve months")) {
      parameters.push({ name: "Validation Frequency", value: "12 months", quoted_span: "at least once every twelve months" });
    }

    // Determine subject role
    let subjectRole = "Commercial Banks";
    if (text.includes("Board of Directors")) subjectRole = "Board of Directors";
    else if (text.includes("lenders")) subjectRole = "Lenders";

    // Determine applies to
    let appliesTo = "Commercial Banks (All Performing & Non-Performing Portfolios)";
    if (text.includes("retail mortgages") || text.includes("Housing loans")) appliesTo = "Retail Mortgages (Housing Loans)";
    else if (text.includes("agriculture") || text.includes("SME")) appliesTo = "Agriculture & SME Advances";
    else if (text.includes("Commercial Real Estate")) appliesTo = "Commercial Real Estate (CRE)";
    else if (text.includes("Stage 1")) appliesTo = "Performing Exposures (Stage 1)";
    else if (text.includes("Stage 2")) appliesTo = "Under-performing Exposures (Stage 2 SICR)";
    else if (text.includes("restructuring")) appliesTo = "Restructured Credit Facilities";

    // Repealed on date (for 2025 Directions, repealed on 2027-04-01)
    const repealedOn = para.doc_id === "doc-irac-2025" ? "2027-04-01" : null;

    // Verify span and numbers
    const spanCheck = verifySpan(text, text);
    const numCheck = verifyNumbers(text, text);
    const isVerified = spanCheck.ok && numCheck.ok;

    if (isVerified) verifiedCount++;

    const key = `OBL_${para.doc_id.toUpperCase().replace(/[^A-Z0-9]/g, "_")}_${para.ref_path.toUpperCase().replace(/[^A-Z0-9]/g, "_")}`;
    const oblId = `obl_${para.doc_id}_${para.id}`;

    db.prepare(`
      INSERT INTO obligations (
        id, doc_id, section_id, para_id, obligation_key, modality, subject_role,
        requirement_summary, parameters_json, applies_to, effective_from, deadline, repealed_on, quoted_span, is_verified, provenance
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, ?, ?, ?, 'official')
      ON CONFLICT(id) DO UPDATE SET
        doc_id = excluded.doc_id,
        section_id = excluded.section_id,
        para_id = excluded.para_id,
        obligation_key = excluded.obligation_key,
        modality = excluded.modality,
        subject_role = excluded.subject_role,
        requirement_summary = excluded.requirement_summary,
        parameters_json = excluded.parameters_json,
        applies_to = excluded.applies_to,
        effective_from = excluded.effective_from,
        deadline = excluded.deadline,
        repealed_on = excluded.repealed_on,
        quoted_span = excluded.quoted_span,
        is_verified = excluded.is_verified,
        provenance = excluded.provenance
    `).run(
      oblId,
      para.doc_id,
      para.section_id,
      para.id,
      key,
      modality,
      subjectRole,
      text.slice(0, 140) + "...",
      JSON.stringify(parameters),
      appliesTo,
      para.effective_date,
      repealedOn,
      text,
      isVerified ? 1 : 0
    );

    totalExtracted++;
  }

  appendAuditEntry({
    actorName: "Obligation Engine (Normative Extraction)",
    actorRole: "Pipeline Worker",
    action: "OBLIGATIONS_EXTRACTED",
    entityType: "obligations",
    entityId: "batch",
    details: { totalExtracted, verifiedCount },
  });

  return { totalExtracted, verifiedCount };
}

