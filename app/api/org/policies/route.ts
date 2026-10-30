import { NextResponse } from "next/server";
import { getDb } from "@/src/server/db/connection";

export async function GET() {
  const db = getDb();

  const policies = db.prepare(`
    SELECT pol.*, rp.title as pillar_title
    FROM policies pol
    LEFT JOIN reg_pillars rp ON pol.pillar_id = rp.id
    ORDER BY pol.code ASC
  `).all() as any[];

  const detailedPolicies = policies.map((pol) => {
    const versions = db.prepare(`
      SELECT id, version_label, effective_date, status, redline_diff_summary
      FROM policy_versions
      WHERE policy_id = ?
      ORDER BY effective_date ASC, version_label ASC
    `).all(pol.id) as any[];

    // Get bound products
    const boundProducts = db.prepare(`
      SELECT p.id, p.code, p.name, p.is_negative_control
      FROM bindings b
      JOIN products p ON b.product_id = p.id
      WHERE b.policy_id = ?
      GROUP BY p.id
    `).all(pol.id) as any[];

    return {
      id: pol.id,
      code: pol.code,
      title: pol.title,
      pillarId: pol.pillar_id,
      pillarTitle: pol.pillar_title,
      description: pol.description,
      provenance: pol.provenance,
      versions,
      latestVersion: versions[versions.length - 1] || null,
      boundProducts,
    };
  });

  return NextResponse.json({
    totalPolicies: detailedPolicies.length,
    policies: detailedPolicies,
  });
}

