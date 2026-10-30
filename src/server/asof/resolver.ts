import { getSupabase } from "../db/supabase";

export type AsOfStatus =
  | "not_yet_effective"
  | "in_force"
  | "repealed"
  | "replaced"
  | "effective_date_unresolved";

export interface StatusEvaluation {
  docId: string;
  asOfDate: string;
  status: AsOfStatus;
  effectiveDate: string | null;
  justifyingEdge?: {
    relationType: string;
    targetDocId?: string;
    effectiveDate?: string;
    evidenceSpan?: string;
  };
  reason: string;
}

export function evaluateStatusInMemory(
  doc: { id: string; effective_date?: string | null },
  incomingRelations: Array<{
    id: string;
    rel_type: string;
    src_doc_id: string;
    effective_date?: string | null;
    doc_effective_date?: string | null;
    evidence_span?: string;
  }>,
  asOfDate: string
): StatusEvaluation {
  if (!doc.effective_date) {
    return {
      docId: doc.id,
      asOfDate,
      status: "effective_date_unresolved",
      effectiveDate: null,
      reason: "Document effective date is not yet resolved.",
    };
  }

  if (asOfDate < doc.effective_date) {
    return {
      docId: doc.id,
      asOfDate,
      status: "not_yet_effective",
      effectiveDate: doc.effective_date,
      reason: `As-of date ${asOfDate} precedes document effective date ${doc.effective_date}.`,
    };
  }

  for (const rel of incomingRelations) {
    const activeDate = rel.effective_date || rel.doc_effective_date;
    if (activeDate && asOfDate >= activeDate) {
      if (rel.rel_type === "repeals") {
        return {
          docId: doc.id,
          asOfDate,
          status: "repealed",
          effectiveDate: doc.effective_date,
          justifyingEdge: {
            relationType: rel.rel_type,
            targetDocId: rel.src_doc_id,
            effectiveDate: activeDate,
            evidenceSpan: rel.evidence_span,
          },
          reason: `Repealed by ${rel.src_doc_id} with effect from ${activeDate}.`,
        };
      } else if (rel.rel_type === "replaces") {
        return {
          docId: doc.id,
          asOfDate,
          status: "replaced",
          effectiveDate: doc.effective_date,
          justifyingEdge: {
            relationType: rel.rel_type,
            targetDocId: rel.src_doc_id,
            effectiveDate: activeDate,
            evidenceSpan: rel.evidence_span,
          },
          reason: `Replaced by ${rel.src_doc_id} with effect from ${activeDate}.`,
        };
      }
    }
  }

  return {
    docId: doc.id,
    asOfDate,
    status: "in_force",
    effectiveDate: doc.effective_date,
    reason: `Document is in force on ${asOfDate} (effective since ${doc.effective_date}) and has not been repealed.`,
  };
}

export async function statusOn(docId: string, asOfDate: string): Promise<StatusEvaluation> {
  const supabase = getSupabase();

  const { data: doc, error: docErr } = await supabase
    .from("reg_documents")
    .select("id, title, rbi_ref, issued_date, effective_date")
    .or(`id.eq.${docId},key.eq.${docId}`)
    .maybeSingle();

  if (docErr || !doc) {
    throw new Error(`Regulatory document not found: ${docId}`);
  }

  const { data: incomingRelations } = await supabase
    .from("reg_relations")
    .select("id, rel_type, src_doc_id, effective_date, evidence_span, reg_documents!src_doc_id(effective_date)")
    .eq("target_doc_id", doc.id)
    .in("rel_type", ["repeals", "replaces"])
    .in("status", ["verified", "confirmed"]);

  const formattedRelations = (incomingRelations || []).map((r: any) => ({
    id: r.id,
    rel_type: r.rel_type,
    src_doc_id: r.src_doc_id,
    effective_date: r.effective_date,
    doc_effective_date: r.reg_documents?.effective_date,
    evidence_span: r.evidence_span,
  }));

  return evaluateStatusInMemory(doc, formattedRelations, asOfDate);
}
