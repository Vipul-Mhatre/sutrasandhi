import { NextResponse } from "next/server";
import { getDb } from "@/src/server/db/connection";

export async function GET() {
  const db = getDb();

  const products = db.prepare(`
    SELECT p.*,
           rp.key as pillar_key, rp.title as pillar_title
    FROM products p
    LEFT JOIN bindings b ON p.id = b.product_id
    LEFT JOIN reg_pillars rp ON b.pillar_id = rp.id
    GROUP BY p.id
    ORDER BY p.is_negative_control ASC, p.exposure_book_cr DESC
  `).all() as any[];

  const detailedProducts = products.map((prod) => {
    // Get bound policies
    const policies = db.prepare(`
      SELECT pol.id, pol.code, pol.title, pol.pillar_id
      FROM bindings b
      JOIN policies pol ON b.policy_id = pol.id
      WHERE b.product_id = ?
      GROUP BY pol.id
    `).all(prod.id) as any[];

    // Get bound processes
    const processes = db.prepare(`
      SELECT pr.id, pr.code, pr.name, pr.owner_role, pr.frequency
      FROM bindings b
      JOIN processes pr ON b.process_id = pr.id
      WHERE b.product_id = ?
      GROUP BY pr.id
    `).all(prod.id) as any[];

    // Get bound modules
    const modules = db.prepare(`
      SELECT m.id, m.name, m.category, m.description
      FROM bindings b
      JOIN modules m ON b.module_id = m.id
      WHERE b.product_id = ?
      GROUP BY m.id
    `).all(prod.id) as any[];

    return {
      ...prod,
      isNegativeControl: Boolean(prod.is_negative_control),
      exposureBookCr: prod.exposure_book_cr,
      policies,
      processes,
      modules,
    };
  });

  return NextResponse.json({
    totalProducts: detailedProducts.length,
    products: detailedProducts,
  });
}

