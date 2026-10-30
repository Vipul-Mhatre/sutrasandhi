import { NextResponse } from "next/server";
import { getSupabase } from "@/src/server/db/supabase";
import * as Diff from "diff";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const policyId = searchParams.get("policyId") || "pol-credit-risk";
  const baseVersionLabel = searchParams.get("baseVersion") || "v1.0";
  const targetVersionLabel = searchParams.get("targetVersion") || "v2.0";

  const supabase = getSupabase();

  const [baseRes, targetRes] = await Promise.all([
    supabase
      .from("policy_versions")
      .select("*")
      .eq("policy_id", policyId)
      .eq("version_label", baseVersionLabel)
      .maybeSingle(),
    supabase
      .from("policy_versions")
      .select("*")
      .eq("policy_id", policyId)
      .eq("version_label", targetVersionLabel)
      .maybeSingle(),
  ]);

  const baseVersion = baseRes.data;
  const targetVersion = targetRes.data;

  if (!baseVersion || !targetVersion) {
    return NextResponse.json(
      { error: "One or both specified policy versions were not found" },
      { status: 404 }
    );
  }

  const [baseSectionsRes, targetSectionsRes] = await Promise.all([
    supabase
      .from("policy_sections")
      .select("*")
      .eq("version_id", baseVersion.id)
      .order("ref_path", { ascending: true }),
    supabase
      .from("policy_sections")
      .select("*")
      .eq("version_id", targetVersion.id)
      .order("ref_path", { ascending: true }),
  ]);

  const baseSections = baseSectionsRes.data || [];
  const targetSections = targetSectionsRes.data || [];

  // Compare section by section
  const sectionDiffs: any[] = [];

  for (const tSec of targetSections) {
    // Find matching base section by ref_path or heading
    const bSec = baseSections.find(
      (b: any) => b.ref_path === tSec.ref_path || b.heading.toLowerCase() === tSec.heading.toLowerCase()
    );

    const oldText = bSec ? bSec.text_body : "";
    const newText = tSec.text_body;
    const wordDiff = Diff.diffWordsWithSpace(oldText, newText);

    sectionDiffs.push({
      refPath: tSec.ref_path,
      targetHeading: tSec.heading,
      baseHeading: bSec ? bSec.heading : "Not Present in Predecessor",
      isNew: !bSec,
      isModified: bSec ? oldText !== newText : true,
      oldText,
      newText,
      wordDiff,
    });
  }

  // Check for deleted sections that existed in base but not in target
  for (const bSec of baseSections) {
    const stillExists = targetSections.some(
      (t: any) => t.ref_path === bSec.ref_path || t.heading.toLowerCase() === bSec.heading.toLowerCase()
    );
    if (!stillExists) {
      sectionDiffs.push({
        refPath: bSec.ref_path,
        targetHeading: "Removed in Successor Version",
        baseHeading: bSec.heading,
        isNew: false,
        isModified: true,
        oldText: bSec.text_body,
        newText: "",
        wordDiff: Diff.diffWordsWithSpace(bSec.text_body, ""),
      });
    }
  }

  return NextResponse.json({
    policyId,
    baseVersion: baseVersionLabel,
    targetVersion: targetVersionLabel,
    totalSectionDiffs: sectionDiffs.length,
    modifiedSectionsCount: sectionDiffs.filter((s) => s.isModified).length,
    sectionDiffs,
  });
}
