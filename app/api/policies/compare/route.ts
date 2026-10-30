import { NextResponse } from "next/server";
import { getDb } from "@/src/server/db/connection";
import * as Diff from "diff";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const policyId = searchParams.get("policyId") || "pol-credit-risk";
  const baseVersionLabel = searchParams.get("baseVersion") || "v1.0";
  const targetVersionLabel = searchParams.get("targetVersion") || "v2.0";

  const db = getDb();

  const baseVersion = db.prepare(`
    SELECT * FROM policy_versions WHERE policy_id = ? AND version_label = ?
  `).get(policyId, baseVersionLabel) as any;

  const targetVersion = db.prepare(`
    SELECT * FROM policy_versions WHERE policy_id = ? AND version_label = ?
  `).get(policyId, targetVersionLabel) as any;

  if (!baseVersion || !targetVersion) {
    return NextResponse.json(
      { error: "One or both specified policy versions were not found" },
      { status: 404 }
    );
  }

  const baseSections = db.prepare(`
    SELECT * FROM policy_sections WHERE version_id = ? ORDER BY ref_path ASC
  `).all(baseVersion.id) as any[];

  const targetSections = db.prepare(`
    SELECT * FROM policy_sections WHERE version_id = ? ORDER BY ref_path ASC
  `).all(targetVersion.id) as any[];

  // Compare section by section
  const sectionDiffs: any[] = [];

  for (const tSec of targetSections) {
    // Find matching base section by ref_path or heading
    const bSec = baseSections.find(
      (b) => b.ref_path === tSec.ref_path || b.heading.toLowerCase() === tSec.heading.toLowerCase()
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
      (t) => t.ref_path === bSec.ref_path || t.heading.toLowerCase() === bSec.heading.toLowerCase()
    );
    if (!stillExists) {
      sectionDiffs.push({
        refPath: bSec.ref_path,
        targetHeading: "Removed in Successor Version",
        baseHeading: bSec.heading,
        isNew: false,
        isDeleted: true,
        isModified: true,
        oldText: bSec.text_body,
        newText: "",
        wordDiff: [{ value: bSec.text_body, removed: true }],
      });
    }
  }

  return NextResponse.json({
    policyId,
    baseVersion: {
      id: baseVersion.id,
      label: baseVersion.version_label,
      effectiveDate: baseVersion.effective_date,
      status: baseVersion.status,
    },
    targetVersion: {
      id: targetVersion.id,
      label: targetVersion.version_label,
      effectiveDate: targetVersion.effective_date,
      status: targetVersion.status,
      redlineDiffSummary: targetVersion.redline_diff_summary,
    },
    totalSectionsCompared: sectionDiffs.length,
    modifiedSectionsCount: sectionDiffs.filter((s) => s.isModified).length,
    sectionDiffs,
  });
}

