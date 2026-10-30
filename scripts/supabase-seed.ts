import { getSupabase } from "../src/server/db/supabase";
import { runIngestion } from "../src/server/pipeline/ingest";
import { seedSyntheticOrg } from "./seed";
import fs from "fs";
import path from "path";

export async function seedSupabase() {
  const supabase = getSupabase();
  console.log("================================================================================");
  console.log("       SUTRASANDHI - SUPABASE MASTER SEED RUNNER");
  console.log("================================================================================");

  // 1. Seed Pillars
  console.log("[1/3] Seeding official regulatory pillars...");
  const pillars = [
    { id: "pil-irac-ecl", key: "IRAC_ECL_FRAMEWORK", title: "IRAC & Expected Credit Loss (ECL) Framework", provenance: "official" },
    { id: "pil-stressed-assets", key: "STRESSED_ASSETS_FRAMEWORK", title: "Prudential Framework for Resolution of Stressed Assets", provenance: "official" },
    { id: "pil-credit-risk", key: "CREDIT_RISK_MANAGEMENT", title: "Credit Risk Management & Exposure Norms", provenance: "official" },
  ];

  const { error: pErr } = await supabase.from("reg_pillars").upsert(pillars, { onConflict: "id" });
  if (pErr) console.error("Pillars seed error:", pErr);
  else console.log("✓ Pillars seeded");

  // 2. Ingest Manifest Documents & Authentic RBI Paragraphs
  console.log("[2/3] Ingesting authentic RBI corpus documents & paragraphs...");
  await runIngestion();

  // 3. Seed Synthetic Organization Topology & Policies
  console.log("[3/3] Seeding Demo Bank topology (products, processes, owners, policies)...");
  await seedSyntheticOrg();

  console.log("================================================================================");
  console.log("✓ Master Supabase seeding successfully completed!");
  console.log("================================================================================");
}

if (require.main === module) {
  seedSupabase().catch((err) => {
    console.error("[supabase:seed] Fatal error:", err);
    process.exit(1);
  });
}
