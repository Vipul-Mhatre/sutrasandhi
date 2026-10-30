import { NextResponse } from "next/server";
import { getDb } from "@/src/server/db/connection";

export async function GET() {
  const db = getDb();
  const profile = db.prepare("SELECT * FROM org_profiles LIMIT 1").get() as any;

  if (!profile) {
    return NextResponse.json({ error: "Organization profile not found" }, { status: 404 });
  }

  const productsCount = db.prepare("SELECT COUNT(*) as c FROM products").get() as { c: number };
  const processesCount = db.prepare("SELECT COUNT(*) as c FROM processes").get() as { c: number };
  const policiesCount = db.prepare("SELECT COUNT(*) as c FROM policies").get() as { c: number };
  const modulesCount = db.prepare("SELECT COUNT(*) as c FROM modules").get() as { c: number };

  return NextResponse.json({
    profile: {
      ...profile,
      loan_book_size_cr: profile.loan_book_size_cr,
      car_ratio: profile.car_ratio,
    },
    counts: {
      products: productsCount.c,
      processes: processesCount.c,
      policies: policiesCount.c,
      modules: modulesCount.c,
    },
  });
}

