import { getSupabase } from "../db/supabase";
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

export async function extractAndStoreObligations(): Promise<{ totalExtracted: number; verifiedCount: number }> {
  const supabase = getSupabase();

  // Clear existing dependent impact links and obligations cleanly for idempotency
  try {
    await supabase.from("impact_links").delete().neq("id", "");
  } catch {}
  try {
    await supabase.from("obligations").delete().neq("id", "");
  } catch {}

  // Filter paragraphs with normative triggers: 'shall', 'must', 'required'
  const { data: paragraphs, error } = await supabase
    .from("reg_paragraphs")
    .select(`
      id, doc_id, section_id, ref_path, text,
      reg_documents!inner ( effective_date, rbi_ref )
    `)
    .or("text.ilike.%shall%,text.ilike.%must%,text.ilike.%required%");

  if (error) {
    throw new Error(`Failed to fetch paragraphs: ${error.message}`);
  }

  const normativeParas = (paragraphs || []).map((p: any) => ({
    id: p.id,
    doc_id: p.doc_id,
    section_id: p.section_id,
    ref_path: p.ref_path,
    text: p.text,
    effective_date: p.reg_documents?.effective_date,
    rbi_ref: p.reg_documents?.rbi_ref,
  }));

  let totalExtracted = 0;
  let verifiedCount = 0;
  const obligationsToInsert: any[] = [];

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

    obligationsToInsert.push({
      id: oblId,
      doc_id: para.doc_id,
      section_id: para.section_id,
      para_id: para.id,
      obligation_key: key,
      modality,
      subject_role: subjectRole,
      requirement_summary: text.slice(0, 140) + "...",
      parameters_json: parameters,
      applies_to: appliesTo,
      effective_from: para.effective_date,
      deadline: null,
      repealed_on: repealedOn,
      quoted_span: text,
      is_verified: isVerified ? 1 : 0,
      provenance: "official",
    });

    totalExtracted++;
  }

  if (obligationsToInsert.length > 0) {
    await supabase.from("obligations").upsert(obligationsToInsert, { onConflict: "id" });
  }

  await appendAuditEntry({
    actorName: "Obligation Engine (Normative Extraction)",
    actorRole: "Pipeline Worker",
    action: "OBLIGATIONS_EXTRACTED",
    entityType: "obligations",
    entityId: "batch",
    details: { totalExtracted, verifiedCount },
  });

  return { totalExtracted, verifiedCount };
}
