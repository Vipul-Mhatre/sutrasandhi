import { getDb } from "../db/connection";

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

export function statusOn(docId: string, asOfDate: string): StatusEvaluation {
  const db = getDb();

  const doc = db.prepare(`
    SELECT id, title, rbi_ref, issued_date, effective_date
    FROM reg_documents
    WHERE id = ? OR key = ?
  `).get(docId, docId) as any;

  if (!doc) {
    throw new Error(`Regulatory document not found: ${docId}`);
  }

  // 1. Check if effective date is resolved
  if (!doc.effective_date) {
    return {
      docId: doc.id,
      asOfDate,
      status: "effective_date_unresolved",
      effectiveDate: null,
      reason: "Document effective date is not yet resolved.",
    };
  }

  // 2. Check if asOfDate is before effective date
  if (asOfDate < doc.effective_date) {
    return {
      docId: doc.id,
      asOfDate,
      status: "not_yet_effective",
      effectiveDate: doc.effective_date,
      reason: `As-of date ${asOfDate} precedes document effective date ${doc.effective_date}.`,
    };
  }

  // 3. Check if repealed or replaced by another instrument that is effective on or before asOfDate
  const incomingRelations = db.prepare(`
    SELECT r.id, r.rel_type, r.src_doc_id, r.effective_date as rel_effective_date, r.evidence_span,
           d.effective_date as doc_effective_date
    FROM reg_relations r
    LEFT JOIN reg_documents d ON r.src_doc_id = d.id
    WHERE r.target_doc_id = ? AND r.rel_type IN ('repeals', 'replaces')
    AND r.status IN ('verified', 'confirmed')
  `).all(doc.id) as any[];

  for (const rel of incomingRelations) {
    const activeDate = rel.rel_effective_date || rel.doc_effective_date;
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

  // 4. In force
  return {
    docId: doc.id,
    asOfDate,
    status: "in_force",
    effectiveDate: doc.effective_date,
    reason: `Document is in force on ${asOfDate} (effective since ${doc.effective_date}) and has not been repealed.`,
  };
}

