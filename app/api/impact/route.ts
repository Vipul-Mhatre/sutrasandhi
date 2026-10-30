import { NextResponse } from "next/server";
import { runTriLayerImpact } from "@/src/server/pipeline/impact";
import { getSupabase } from "@/src/server/db/supabase";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const eventId = searchParams.get("eventId") || "evt-ecl-2026";
  const forceRecalc = searchParams.get("recalc") === "true";

  const supabase = getSupabase();

  // If already calculated and not forced recalc, return from DB
  const { data: existingLinks } = await supabase
    .from("impact_links")
    .select("*")
    .eq("event_id", eventId);

  if (existingLinks && existingLinks.length > 0 && !forceRecalc) {
    const formatted = existingLinks.map((l: any) => ({
      id: l.id,
      eventId: l.event_id,
      obligationId: l.obligation_id,
      layer: l.layer,
      targetType: l.target_type,
      targetId: l.target_id,
      relation: l.relation,
      gapSummary: l.gap_summary,
      oldSpan: l.old_span,
      newSpan: l.new_span,
      modelConfidence: l.model_confidence,
      isConfirmed: Boolean(l.is_confirmed),
      confirmedBy: l.confirmed_by,
      confirmedAt: l.confirmed_at,
      isNegativeControlViolation: Boolean(l.is_negative_control_violation),
    }));

    return NextResponse.json({
      eventId,
      totalLinks: formatted.length,
      policyTrackCount: formatted.filter((l) => l.layer === "policy").length,
      processTrackCount: formatted.filter((l) => l.layer === "process").length,
      systemTrackCount: formatted.filter((l) => l.layer === "system").length,
      mustUpdateCount: formatted.filter((l) => l.relation === "must_update").length,
      mustReviewCount: formatted.filter((l) => l.relation === "must_review").length,
      noImpactCount: formatted.filter((l) => l.relation === "no_impact").length,
      links: formatted,
    });
  }

  // Calculate afresh via parallel DAG
  const summary = await runTriLayerImpact(eventId);
  return NextResponse.json(summary);
}
