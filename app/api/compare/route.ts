import { NextResponse } from "next/server";
import { computeAlignments } from "@/src/server/pipeline/align";
import { parseAndApplyPatches } from "@/src/server/pipeline/patch";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const baseDoc = searchParams.get("baseDoc") || "doc-irac-2025";
  const targetDoc = searchParams.get("targetDoc") || "doc-ecl-2026";
  const mode = searchParams.get("mode") || "replacement"; // 'replacement' | 'patch'

  try {
    if (mode === "patch") {
      const patches = await parseAndApplyPatches(targetDoc, baseDoc);
      return NextResponse.json({
        mode: "patch",
        baseDocId: baseDoc,
        amendmentDocId: targetDoc,
        provenance: "Derived consolidation, not an official RBI text",
        consolidatedParagraphs: patches,
      });
    }

    // Default: Replacement Compare (v1 vs v2)
    const alignments = await computeAlignments(baseDoc, targetDoc);
    return NextResponse.json({
      mode: "replacement",
      baseDocId: baseDoc,
      targetDocId: targetDoc,
      totalAlignments: alignments.length,
      alignments,
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
