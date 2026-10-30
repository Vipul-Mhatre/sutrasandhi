import fs from "fs";
import path from "path";
import { getSupabase } from "../src/server/db/supabase";
import { appendAuditEntry } from "../src/server/audit/chain";

export async function seedSyntheticOrg(): Promise<{
  orgSeeded: boolean;
  productsCount: number;
  processesCount: number;
  modulesCount: number;
  ownersCount: number;
  policiesCount: number;
  versionsCount: number;
  edgesCount: number;
  sectionsCount: number;
  bindingsCount: number;
}> {
  const supabase = getSupabase();
  const rootDir = process.cwd();

  // 0. Seed Regulatory Change Events
  await supabase.from("reg_change_events").upsert({
    id: "evt-ecl-2026",
    key: "EVT_ECL_2026",
    title: "Reserve Bank of India (Asset Classification, Provisioning and ECL) Directions, 2026",
    pillar_id: "pil-irac-ecl",
    primary_effective_date: "2027-04-01",
    summary: "Comprehensive migration to expected credit loss (ECL) staging, calibrated regulatory floors, and repeal of 2025 Directions.",
    status: "active",
    created_at: "2026-04-27T00:00:00Z",
  }, { onConflict: "id" });

  try {
    await supabase.from("change_event_documents").upsert([
      { event_id: "evt-ecl-2026", doc_id: "doc-ecl-2026", role: "primary" },
      { event_id: "evt-ecl-2026", doc_id: "doc-irac-2025", role: "repealed" },
    ], { onConflict: "event_id,doc_id" });
  } catch {}

  // 1. Seed Org Profile
  const orgPath = path.join(rootDir, "data/synthetic/org_profile.json");
  const org = JSON.parse(fs.readFileSync(orgPath, "utf-8"));
  await supabase.from("org_profiles").upsert({
    id: org.id,
    name: org.name,
    institution_type: org.institution_type,
    currency: org.currency,
    loan_book_size_cr: org.loan_book_size_cr,
    car_ratio: org.car_ratio,
    provenance: org.provenance || "synthetic",
  }, { onConflict: "id" });

  // 2. Seed Modules from config/modules.json
  const modulesPath = path.join(rootDir, "config/modules.json");
  const modules = JSON.parse(fs.readFileSync(modulesPath, "utf-8"));
  const moduleRows = modules.map((m: any) => ({
    id: m.id,
    name: m.name,
    category: m.systemTier,
    description: m.description,
    provenance: "synthetic",
  }));
  await supabase.from("modules").upsert(moduleRows, { onConflict: "id" });

  // 3. Seed Products
  const productsPath = path.join(rootDir, "data/synthetic/products.json");
  const products = JSON.parse(fs.readFileSync(productsPath, "utf-8"));
  const productRows = products.map((p: any) => ({
    id: p.id,
    org_id: p.org_id,
    code: p.code,
    name: p.name,
    division: p.division,
    is_negative_control: Boolean(p.is_negative_control),
    expected_unaffected: Boolean(p.expected_unaffected),
    exposure_book_cr: p.exposure_book_cr || 0,
    provenance: p.provenance || "synthetic",
  }));
  await supabase.from("products").upsert(productRows, { onConflict: "id" });

  // 4. Seed Processes
  const processesPath = path.join(rootDir, "data/synthetic/processes.json");
  const processes = JSON.parse(fs.readFileSync(processesPath, "utf-8"));
  const processRows = processes.map((pr: any) => ({
    id: pr.id,
    org_id: pr.org_id,
    code: pr.code,
    name: pr.name,
    owner_role: pr.owner_role,
    frequency: pr.frequency,
    provenance: pr.provenance || "synthetic",
  }));
  await supabase.from("processes").upsert(processRows, { onConflict: "id" });

  // 5. Seed Owners
  const ownersPath = path.join(rootDir, "data/synthetic/owners.json");
  const owners = JSON.parse(fs.readFileSync(ownersPath, "utf-8"));
  const ownerRows = owners.map((o: any) => ({
    id: o.id,
    name: o.name,
    role_title: o.role_title,
    email: o.email,
    provenance: o.provenance || "synthetic",
  }));
  await supabase.from("org_owners").upsert(ownerRows, { onConflict: "id" });

  // 6. Seed Policies, Versions, Edges, Sections
  const policiesPath = path.join(rootDir, "data/synthetic/policies.json");
  const policies = JSON.parse(fs.readFileSync(policiesPath, "utf-8"));
  let versionsCount = 0;
  let edgesCount = 0;
  let sectionsCount = 0;

  const policyRows: any[] = [];
  const versionRows: any[] = [];
  const edgeRows: any[] = [];
  const sectionRows: any[] = [];

  for (const pol of policies) {
    policyRows.push({
      id: pol.id,
      code: pol.code,
      title: pol.title,
      pillar_id: pol.pillar_id,
      description: pol.description,
      provenance: pol.provenance || "synthetic",
    });

    for (const v of pol.versions || []) {
      versionsCount++;
      versionRows.push({
        id: v.id,
        policy_id: pol.id,
        version_label: v.version_label,
        effective_date: v.effective_date,
        status: v.status,
        redline_diff_summary: v.redline_diff_summary,
        provenance: "synthetic",
      });

      for (const parent of v.parents || []) {
        edgesCount++;
        edgeRows.push({
          id: `pve_${parent.parent_version_id}_to_${v.id}`,
          parent_version_id: parent.parent_version_id,
          child_version_id: v.id,
          edge_type: parent.edge_type,
          provenance: "synthetic",
        });
      }

      for (const s of v.sections || []) {
        sectionsCount++;
        sectionRows.push({
          id: s.id,
          version_id: v.id,
          parent_section_id: null,
          level: s.level,
          ref_path: s.ref_path,
          heading: s.heading,
          text_body: s.text_body,
          summary: s.summary,
          provenance: "synthetic",
        });
      }
    }
  }

  if (policyRows.length > 0) await supabase.from("policies").upsert(policyRows, { onConflict: "id" });
  if (versionRows.length > 0) await supabase.from("policy_versions").upsert(versionRows, { onConflict: "id" });
  if (edgeRows.length > 0) await supabase.from("policy_version_edges").upsert(edgeRows, { onConflict: "id" });
  if (sectionRows.length > 0) await supabase.from("policy_sections").upsert(sectionRows, { onConflict: "id" });

  // 7. Seed Bindings
  const bindingsPath = path.join(rootDir, "data/synthetic/bindings.json");
  const bindings = JSON.parse(fs.readFileSync(bindingsPath, "utf-8"));
  try {
    await supabase.from("bindings").upsert(bindings, { onConflict: "id" });
  } catch {}

  await appendAuditEntry({
    actorName: "Seed Engine",
    actorRole: "System Setup",
    action: "SYNTHETIC_DATA_SEEDED",
    entityType: "organization",
    entityId: org.id,
    details: {
      products: products.length,
      processes: processes.length,
      modules: modules.length,
      owners: owners.length,
      policies: policies.length,
      versions: versionsCount,
      edges: edgesCount,
      sections: sectionsCount,
      bindings: bindings.length,
    },
  });

  return {
    orgSeeded: true,
    productsCount: products.length,
    processesCount: processes.length,
    modulesCount: modules.length,
    ownersCount: owners.length,
    policiesCount: policies.length,
    versionsCount,
    edgesCount,
    sectionsCount,
    bindingsCount: bindings.length,
  };
}

async function main() {
  console.log("[seed] Seeding Demo Bank (synthetic) institutional structure into Supabase...");
  const stats = await seedSyntheticOrg();
  console.log("-------------------------------------------------------------------");
  console.log(`[seed] Org: Demo Bank (synthetic)`);
  console.log(`[seed] Products: ${stats.productsCount} (including negative control)`);
  console.log(`[seed] Processes: ${stats.processesCount}`);
  console.log(`[seed] Modules: ${stats.modulesCount}`);
  console.log(`[seed] Owners: ${stats.ownersCount}`);
  console.log(`[seed] Policies: ${stats.policiesCount}`);
  console.log(`[seed] Policy Versions: ${stats.versionsCount}`);
  console.log(`[seed] Version Graph Edges: ${stats.edgesCount}`);
  console.log(`[seed] Granular Policy Sections: ${stats.sectionsCount}`);
  console.log(`[seed] Bindings: ${stats.bindingsCount}`);
  console.log("-------------------------------------------------------------------");
  console.log("[seed] Seeding complete and audit entry appended.");
}

if (require.main === module) {
  main().catch((err) => {
    console.error("[seed] Seeding failed:", err);
    process.exit(1);
  });
}
