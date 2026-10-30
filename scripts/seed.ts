import fs from "fs";
import path from "path";
import { getDb } from "../src/server/db/connection";
import { runMigrations } from "../src/server/db/migrate";
import { appendAuditEntry } from "../src/server/audit/chain";

export function seedSyntheticOrg(): {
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
} {
  // Ensure migrations are run first
  runMigrations();

  const db = getDb();
  const rootDir = process.cwd();

  // 0. Seed Regulatory Change Events
  db.prepare(`
    INSERT INTO reg_change_events (id, key, title, pillar_id, primary_effective_date, summary, status, created_at)
    VALUES (?, ?, ?, ?, ?, ?, 'active', ?)
    ON CONFLICT(id) DO UPDATE SET
      key = excluded.key,
      title = excluded.title,
      pillar_id = excluded.pillar_id,
      primary_effective_date = excluded.primary_effective_date,
      summary = excluded.summary,
      status = excluded.status,
      created_at = excluded.created_at
  `).run(
    "evt-ecl-2026",
    "EVT_ECL_2026",
    "Reserve Bank of India (Asset Classification, Provisioning and ECL) Directions, 2026",
    "pil-irac-ecl",
    "2027-04-01",
    "Comprehensive migration to expected credit loss (ECL) staging, calibrated regulatory floors, and repeal of 2025 Directions.",
    "2026-04-27T00:00:00Z"
  );

  // Link event documents if reg_documents are ingested
  try {
    db.prepare(`
      INSERT INTO change_event_documents (event_id, doc_id, role)
      VALUES ('evt-ecl-2026', 'doc-ecl-2026', 'primary')
      ON CONFLICT DO NOTHING
    `).run();
    db.prepare(`
      INSERT INTO change_event_documents (event_id, doc_id, role)
      VALUES ('evt-ecl-2026', 'doc-irac-2025', 'repealed')
      ON CONFLICT DO NOTHING
    `).run();
  } catch {}

  // 1. Seed Org Profile
  const orgPath = path.join(rootDir, "data/synthetic/org_profile.json");
  const org = JSON.parse(fs.readFileSync(orgPath, "utf-8"));
  db.prepare(`
    INSERT INTO org_profiles (id, name, institution_type, currency, loan_book_size_cr, car_ratio, provenance)
    VALUES (?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      name = excluded.name,
      institution_type = excluded.institution_type,
      currency = excluded.currency,
      loan_book_size_cr = excluded.loan_book_size_cr,
      car_ratio = excluded.car_ratio,
      provenance = excluded.provenance
  `).run(org.id, org.name, org.institution_type, org.currency, org.loan_book_size_cr, org.car_ratio, org.provenance || "synthetic");

  // 2. Seed Modules from config/modules.json
  const modulesPath = path.join(rootDir, "config/modules.json");
  const modules = JSON.parse(fs.readFileSync(modulesPath, "utf-8"));
  for (const m of modules) {
    db.prepare(`
      INSERT INTO modules (id, name, category, description, provenance)
      VALUES (?, ?, ?, ?, 'synthetic')
      ON CONFLICT(id) DO UPDATE SET
        name = excluded.name,
        category = excluded.category,
        description = excluded.description,
        provenance = excluded.provenance
    `).run(m.id, m.name, m.systemTier, m.description);
  }

  // 3. Seed Products
  const productsPath = path.join(rootDir, "data/synthetic/products.json");
  const products = JSON.parse(fs.readFileSync(productsPath, "utf-8"));
  for (const p of products) {
    db.prepare(`
      INSERT INTO products (id, org_id, code, name, division, is_negative_control, expected_unaffected, exposure_book_cr, provenance)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET
        org_id = excluded.org_id,
        code = excluded.code,
        name = excluded.name,
        division = excluded.division,
        is_negative_control = excluded.is_negative_control,
        expected_unaffected = excluded.expected_unaffected,
        exposure_book_cr = excluded.exposure_book_cr,
        provenance = excluded.provenance
    `).run(
      p.id,
      p.org_id,
      p.code,
      p.name,
      p.division,
      p.is_negative_control ? 1 : 0,
      p.expected_unaffected ? 1 : 0,
      p.exposure_book_cr || 0,
      p.provenance || "synthetic"
    );
  }

  // 4. Seed Processes
  const processesPath = path.join(rootDir, "data/synthetic/processes.json");
  const processes = JSON.parse(fs.readFileSync(processesPath, "utf-8"));
  for (const pr of processes) {
    db.prepare(`
      INSERT INTO processes (id, org_id, code, name, owner_role, frequency, provenance)
      VALUES (?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET
        org_id = excluded.org_id,
        code = excluded.code,
        name = excluded.name,
        owner_role = excluded.owner_role,
        frequency = excluded.frequency,
        provenance = excluded.provenance
    `).run(pr.id, pr.org_id, pr.code, pr.name, pr.owner_role, pr.frequency, pr.provenance || "synthetic");
  }

  // 5. Seed Owners
  const ownersPath = path.join(rootDir, "data/synthetic/owners.json");
  const owners = JSON.parse(fs.readFileSync(ownersPath, "utf-8"));
  for (const o of owners) {
    db.prepare(`
      INSERT INTO owners (id, name, role_title, email, provenance)
      VALUES (?, ?, ?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET
        name = excluded.name,
        role_title = excluded.role_title,
        email = excluded.email,
        provenance = excluded.provenance
    `).run(o.id, o.name, o.role_title, o.email, o.provenance || "synthetic");
  }

  // 6. Seed Policies, Policy Versions, Edges, and Sections
  const policiesPath = path.join(rootDir, "data/synthetic/policies.json");
  const policies = JSON.parse(fs.readFileSync(policiesPath, "utf-8"));
  let versionsCount = 0;
  let edgesCount = 0;
  let sectionsCount = 0;

  for (const pol of policies) {
    db.prepare(`
      INSERT INTO policies (id, code, title, pillar_id, description, provenance)
      VALUES (?, ?, ?, ?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET
        code = excluded.code,
        title = excluded.title,
        pillar_id = excluded.pillar_id,
        description = excluded.description,
        provenance = excluded.provenance
    `).run(pol.id, pol.code, pol.title, pol.pillar_id, pol.description, pol.provenance || "synthetic");

    for (const v of pol.versions || []) {
      versionsCount++;
      db.prepare(`
        INSERT INTO policy_versions (id, policy_id, version_label, effective_date, status, redline_diff_summary, provenance)
        VALUES (?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(id) DO UPDATE SET
          policy_id = excluded.policy_id,
          version_label = excluded.version_label,
          effective_date = excluded.effective_date,
          status = excluded.status,
          redline_diff_summary = excluded.redline_diff_summary,
          provenance = excluded.provenance
      `).run(v.id, pol.id, v.version_label, v.effective_date, v.status, v.redline_diff_summary, "synthetic");

      for (const parent of v.parents || []) {
        edgesCount++;
        const edgeId = `pve_${parent.parent_version_id}_to_${v.id}`;
        db.prepare(`
          INSERT INTO policy_version_edges (id, parent_version_id, child_version_id, edge_type, provenance)
          VALUES (?, ?, ?, ?, ?)
          ON CONFLICT(id) DO UPDATE SET
            parent_version_id = excluded.parent_version_id,
            child_version_id = excluded.child_version_id,
            edge_type = excluded.edge_type,
            provenance = excluded.provenance
        `).run(edgeId, parent.parent_version_id, v.id, parent.edge_type, "synthetic");
      }

      for (const s of v.sections || []) {
        sectionsCount++;
        db.prepare(`
          INSERT INTO policy_sections (id, version_id, parent_section_id, level, ref_path, heading, text_body, summary, provenance)
          VALUES (?, ?, NULL, ?, ?, ?, ?, ?, ?)
          ON CONFLICT(id) DO UPDATE SET
            version_id = excluded.version_id,
            parent_section_id = excluded.parent_section_id,
            level = excluded.level,
            ref_path = excluded.ref_path,
            heading = excluded.heading,
            text_body = excluded.text_body,
            summary = excluded.summary,
            provenance = excluded.provenance
        `).run(s.id, v.id, s.level, s.ref_path, s.heading, s.text_body, s.summary, "synthetic");
      }
    }
  }

  // 7. Seed Bindings
  const bindingsPath = path.join(rootDir, "data/synthetic/bindings.json");
  const bindings = JSON.parse(fs.readFileSync(bindingsPath, "utf-8"));
  for (const b of bindings) {
    db.prepare(`
      INSERT INTO bindings (id, product_id, process_id, policy_id, module_id, pillar_id)
      VALUES (?, ?, ?, ?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET
        product_id = excluded.product_id,
        process_id = excluded.process_id,
        policy_id = excluded.policy_id,
        module_id = excluded.module_id,
        pillar_id = excluded.pillar_id
    `).run(b.id, b.product_id, b.process_id, b.policy_id, b.module_id, b.pillar_id);
  }

  appendAuditEntry({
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
  console.log("[seed] Seeding Demo Bank (synthetic) institutional structure...");
  const stats = seedSyntheticOrg();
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
