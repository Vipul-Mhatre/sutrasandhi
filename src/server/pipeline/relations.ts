import { getSupabase } from "../db/supabase";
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

export async function extractAndStoreRelations(): Promise<{ totalRelations: number; flaggedCount: number }> {
  const supabase = getSupabase();

  // Clear existing relations to ensure clean idempotency
  await supabase.from("reg_relations").delete().neq("id", "");

  // Fetch all paragraphs and existing documents
  const [paragraphsRes, docsRes] = await Promise.all([
    supabase.from("reg_paragraphs").select("id, doc_id, ref_path, text"),
    supabase.from("reg_documents").select("id, key, rbi_ref, title, effective_date"),
  ]);

  const paragraphs = paragraphsRes.data || [];
  const existingDocs = docsRes.data || [];

  const findMatchingDoc = (rawRef: string) => {
    return existingDocs.find(
      (d: any) =>
        d.rbi_ref.toLowerCase().includes(rawRef.toLowerCase()) ||
        rawRef.toLowerCase().includes(d.rbi_ref.toLowerCase()) ||
        (d.key && rawRef.toLowerCase().includes(d.key.toLowerCase()))
    );
  };

  let totalRelations = 0;
  let flaggedCount = 0;
  const relationsToInsert: any[] = [];
  const alertsToInsert: any[] = [];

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
      const srcDoc = existingDocs.find((d: any) => d.id === cand.srcDocId);
      const effectiveDate = cand.effectiveDate || (srcDoc ? srcDoc.effective_date : (matchedDoc ? matchedDoc.effective_date : null));

      let status = "verified";
      if (!targetDocId) {
        status = "flagged";
        flaggedCount++;

        // Raise structured Admin Alert with 3-item checklist
        const alertId = `alt_unresolved_${cand.srcDocId}_${Date.now().toString(36)}`;
        alertsToInsert.push({
          id: alertId,
          step_number: 2,
          severity: "high_hitl",
          title: `Unresolved Regulatory Target: "${cand.targetRaw}" in ${cand.srcDocId}`,
          what_can_be_done: `The document references external circular "${cand.targetRaw}" which is not currently ingested in Demo Bank's library.`,
          plan_text: "Search RBI repository for target circular ID; ingest PDF or confirm external legacy status.",
          checklist_json: [
            { id: "c1", label: `Search official RBI database for ${cand.targetRaw}`, checked: false },
            { id: "c2", label: "Verify whether circular was repealed by an intermediate instrument", checked: false },
            { id: "c3", label: "Attach external note or ingest circular into data/raw/", checked: false },
          ],
          status: "open",
        });
      }

      const relationId = `rel_${cand.srcDocId}_${targetDocId || "ext"}_${cand.relType}_${Math.random().toString(36).slice(2, 6)}`;

      relationsToInsert.push({
        id: relationId,
        src_doc_id: cand.srcDocId,
        src_para_id: cand.srcParaId,
        rel_type: cand.relType,
        target_raw: cand.targetRaw,
        target_doc_id: targetDocId,
        target_para_ref: para.ref_path,
        effective_date: effectiveDate,
        evidence_span: cand.evidenceSpan,
        savings_clause_span: cand.savingsClauseSpan || null,
        status,
        extractor: "regex",
        model_confidence: cand.confidence,
        provenance: "official",
      });

      totalRelations++;
    }
  }

  if (alertsToInsert.length > 0) {
    await supabase.from("pipeline_alerts").upsert(alertsToInsert, { onConflict: "id" });
  }

  if (relationsToInsert.length > 0) {
    await supabase.from("reg_relations").upsert(relationsToInsert, { onConflict: "id" });
  }

  await appendAuditEntry({
    actorName: "Relation Engine (Deterministic)",
    actorRole: "Pipeline Worker",
    action: "RELATIONS_EXTRACTED",
    entityType: "reg_relations",
    entityId: "batch",
    details: { totalRelations, flaggedCount },
  });

  return { totalRelations, flaggedCount };
}

export async function resolveChain(docId: string): Promise<ResolvedChain> {
  const supabase = getSupabase();

  const { data: rootDoc, error } = await supabase
    .from("reg_documents")
    .select("*")
    .or(`id.eq.${docId},key.eq.${docId}`)
    .maybeSingle();

  if (error || !rootDoc) {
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

    const { data: rels } = await supabase
      .from("reg_relations")
      .select(`
        *,
        src:reg_documents!src_doc_id(title, rbi_ref),
        tgt:reg_documents!target_doc_id(title, rbi_ref)
      `)
      .eq("src_doc_id", currentDocId);

    for (const r of rels || []) {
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
        sourceTitle: r.src?.title || "",
        sourceRef: r.src?.rbi_ref || "",
        relType: r.rel_type,
        targetDocId: r.target_doc_id,
        targetRef: r.tgt?.rbi_ref || r.target_raw,
        targetTitle: r.tgt?.title,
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
