import { getDb } from "../db/connection";
import { detectCandidatesInParagraph } from "./candidate-detector";
import { verifySpan } from "../verify/citation";
import { appendAuditEntry } from "../audit/chain";

export interface ChainHop {
  hopNumber: number;
  sourceDocId: string;
  sourceTitle: string;
  sourceRef: string;
  relType: string;
  targetDocId: string | null;
  targetRef: string;
  targetTitle?: string;
  effectiveDate: string | null;
  evidenceSpan: string;
  savingsClauseSpan?: string;
  isVerified: boolean;
  isUnresolved: boolean;
}

export interface ResolvedChain {
  rootDocId: string;
  totalHops: number;
  hops: ChainHop[];
  savingsClauseFound: boolean;
  hasUnresolvedLeaves: boolean;
  hasCycles: boolean;
}

export function extractAndStoreRelations(): { totalRelations: number; flaggedCount: number } {
  const db = getDb();

  // Clear existing relations to ensure clean idempotency
  db.prepare("DELETE FROM reg_relations").run();

  // Fetch all paragraphs
  const paragraphs = db.prepare(`
    SELECT id, doc_id, ref_path, text
    FROM reg_paragraphs
  `).all() as any[];

  // Fetch all existing documents for target resolution
  const existingDocs = db.prepare(`
    SELECT id, key, rbi_ref, title, effective_date
    FROM reg_documents
  `).all() as any[];

  const findMatchingDoc = (rawRef: string) => {
    return existingDocs.find(
      (d) =>
        d.rbi_ref.toLowerCase().includes(rawRef.toLowerCase()) ||
        rawRef.toLowerCase().includes(d.rbi_ref.toLowerCase()) ||
        (d.key && rawRef.toLowerCase().includes(d.key.toLowerCase()))
    );
  };

  let totalRelations = 0;
  let flaggedCount = 0;

  for (const para of paragraphs) {
    const candidates = detectCandidatesInParagraph({
      docId: para.doc_id,
      paraId: para.id,
      text: para.text,
    });

    for (const cand of candidates) {
      // 1. Verify span
      const spanCheck = verifySpan(cand.evidenceSpan, para.text);
      if (!spanCheck.ok) {
        continue;
      }

      // 2. Resolve target against database documents
      const matchedDoc = cand.targetRefMatch ? findMatchingDoc(cand.targetRefMatch) : null;
      const targetDocId = matchedDoc ? matchedDoc.id : null;
      const srcDoc = existingDocs.find((d) => d.id === cand.srcDocId);
      const effectiveDate = cand.effectiveDate || (srcDoc ? srcDoc.effective_date : (matchedDoc ? matchedDoc.effective_date : null));

      let status = "verified";
      if (!targetDocId) {
        status = "flagged";
        flaggedCount++;

        // Raise structured Admin Alert with 3-item checklist
        const alertId = `alt_unresolved_${cand.srcDocId}_${Date.now().toString(36)}`;
        db.prepare(`
          INSERT INTO pipeline_alerts (id, step_number, severity, title, what_can_be_done, plan_text, checklist_json, status)
          VALUES (?, 2, 'high_hitl', ?, ?, ?, ?, 'open')
        `).run(
          alertId,
          `Unresolved Regulatory Target: "${cand.targetRaw}" in ${cand.srcDocId}`,
          `The document references external circular "${cand.targetRaw}" which is not currently ingested in Demo Bank's library.`,
          "Search RBI repository for target circular ID; ingest PDF or confirm external legacy status.",
          JSON.stringify([
            { id: "c1", label: `Search official RBI database for ${cand.targetRaw}`, checked: false },
            { id: "c2", label: "Verify whether circular was repealed by an intermediate instrument", checked: false },
            { id: "c3", label: "Attach external note or ingest circular into data/raw/", checked: false },
          ])
        );
      }

      const relationId = `rel_${cand.srcDocId}_${targetDocId || "ext"}_${cand.relType}_${Math.random().toString(36).slice(2, 6)}`;

      db.prepare(`
        INSERT OR REPLACE INTO reg_relations (
          id, src_doc_id, src_para_id, rel_type, target_raw, target_doc_id, target_para_ref,
          effective_date, evidence_span, savings_clause_span, status, extractor, model_confidence, provenance
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'regex', ?, 'official')
      `).run(
        relationId,
        cand.srcDocId,
        cand.srcParaId,
        cand.relType,
        cand.targetRaw,
        targetDocId,
        para.ref_path,
        effectiveDate,
        cand.evidenceSpan,
        cand.savingsClauseSpan || null,
        status,
        cand.confidence
      );

      totalRelations++;
    }
  }

  appendAuditEntry({
    actorName: "Relation Engine (Deterministic)",
    actorRole: "Pipeline Worker",
    action: "RELATIONS_EXTRACTED",
    entityType: "reg_relations",
    entityId: "batch",
    details: { totalRelations, flaggedCount },
  });

  return { totalRelations, flaggedCount };
}

export function resolveChain(docId: string): ResolvedChain {
  const db = getDb();

  const rootDoc = db.prepare(`SELECT * FROM reg_documents WHERE id = ? OR key = ?`).get(docId, docId) as any;
  if (!rootDoc) {
    throw new Error(`Document not found: ${docId}`);
  }

  const hops: ChainHop[] = [];
  const visited = new Set<string>();
  let hasCycles = false;
  let savingsClauseFound = false;
  let hasUnresolvedLeaves = false;

  const queue: Array<{ currentDocId: string; hopCount: number }> = [{ currentDocId: rootDoc.id, hopCount: 1 }];

  while (queue.length > 0) {
    const { currentDocId, hopCount } = queue.shift()!;
    if (visited.has(currentDocId)) {
      hasCycles = true;
      continue;
    }
    visited.add(currentDocId);

    const rels = db.prepare(`
      SELECT r.*,
             src.title as src_title, src.rbi_ref as src_ref,
             tgt.title as tgt_title, tgt.rbi_ref as tgt_ref
      FROM reg_relations r
      JOIN reg_documents src ON r.src_doc_id = src.id
      LEFT JOIN reg_documents tgt ON r.target_doc_id = tgt.id
      WHERE r.src_doc_id = ?
    `).all(currentDocId) as any[];

    for (const r of rels) {
      if (r.savings_clause_span) {
        savingsClauseFound = true;
      }

      const isUnresolved = !r.target_doc_id;
      if (isUnresolved) {
        hasUnresolvedLeaves = true;
      }

      hops.push({
        hopNumber: hopCount,
        sourceDocId: r.src_doc_id,
        sourceTitle: r.src_title,
        sourceRef: r.src_ref,
        relType: r.rel_type,
        targetDocId: r.target_doc_id,
        targetRef: r.tgt_ref || r.target_raw,
        targetTitle: r.tgt_title,
        effectiveDate: r.effective_date,
        evidenceSpan: r.evidence_span,
        savingsClauseSpan: r.savings_clause_span,
        isVerified: r.status === "verified" || r.status === "confirmed",
        isUnresolved,
      });

      if (r.target_doc_id && !visited.has(r.target_doc_id)) {
        queue.push({ currentDocId: r.target_doc_id, hopCount: hopCount + 1 });
      }
    }
  }

  return {
    rootDocId: rootDoc.id,
    totalHops: hops.length,
    hops,
    savingsClauseFound,
    hasUnresolvedLeaves,
    hasCycles,
  };
}
