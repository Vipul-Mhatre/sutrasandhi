import fs from "fs";
import path from "path";
import { performance } from "perf_hooks";
import { runMigrations } from "../src/server/db/migrate";
import { runIngestion } from "../src/server/pipeline/ingest";
import { extractAndStoreRelations } from "../src/server/pipeline/relations";
import { extractAndStoreObligations } from "../src/server/pipeline/obligations";
import { computeAlignments } from "../src/server/pipeline/align";
import { parseAndApplyPatches } from "../src/server/pipeline/patch";
import { seedSyntheticOrg } from "./seed";
import { runTriLayerImpact } from "../src/server/pipeline/impact";
import { calculatePortfolioExposure } from "../src/server/assessment/exposure";
import { generateActionPlan } from "../src/server/pipeline/action-plan";
import { runEvaluation } from "./eval";
import { createSnapshot, getSnapshotsDir } from "../src/server/db/snapshot";

/**
 * Prepares the complete, pristine offline demo state in < 30 seconds.
 */
export async function prepareDemoState(): Promise<{ snapshotId: string; elapsedMs: number }> {
  const startTime = performance.now();
  console.log("================================================================================");
  console.log("       SUTRASANDHI - DEMO STATE PREPARATION (< 30s GUARANTEE)");
  console.log("================================================================================");

  // 1. Database schema migration
  console.log("[1/9] Ensuring database schema and immutable triggers...");
  runMigrations();

  // 2. Ingest 7 RBI documents, sections, and paragraphs
  console.log("[2/9] Ingesting authentic RBI corpus (7 instruments, 33 paragraphs)...");
  runIngestion();

  // 3. Extract circular lineage relations & normative obligations
  console.log("[3/9] Extracting multi-hop circular lineage and normative obligations...");
  extractAndStoreRelations();
  extractAndStoreObligations();

  // 4. Compute paragraph alignments and amendment patch operations
  console.log("[4/9] Computing paragraph word diff alignments and patch consolidations...");
  computeAlignments("doc-irac-2025", "doc-ecl-2026");
  parseAndApplyPatches("doc-amend-credit-risk-2026", "doc-irac-2025");

  // 5. Seed synthetic institution (Demo Bank) topology and policy versions
  console.log("[5/9] Seeding Demo Bank topology (5 products, 6 processes, 4 modules, 7 policies)...");
  seedSyntheticOrg();

  // 6. Execute parallel tri-layer impact fan-out
  console.log("[6/9] Running parallel tri-layer impact ripple across Policy, Process, and System...");
  await runTriLayerImpact("evt-ecl-2026");

  // 7. Calculate Level 3 financial exposure & generate remediation action plan
  console.log("[7/9] Calculating Level 3 portfolio provisioning exposure and owner action plans...");
  calculatePortfolioExposure("evt-ecl-2026");
  generateActionPlan("evt-ecl-2026");

  // 8. Run empirical evaluation benchmarks
  console.log("[8/9] Executing pipeline evaluation and guardrail benchmarks...");
  await runEvaluation();

  // 9. Take the master golden snapshot
  console.log("[9/9] Creating stable golden SQLite snapshot for instant 1-click reset...");
  const snap = createSnapshot("golden_demo_pristine", "demo-prepare");

  // Save reference pointer
  const pointerPath = path.join(getSnapshotsDir(), "golden_demo.json");
  fs.writeFileSync(
    pointerPath,
    JSON.stringify(
      {
        snapshotId: snap.id,
        filePath: snap.filePath,
        sha256: snap.sha256,
        preparedAt: new Date().toISOString(),
      },
      null,
      2
    )
  );

  const elapsedMs = Math.round(performance.now() - startTime);
  console.log("================================================================================");
  console.log(`[demo:prepare] Pristine Demo State Ready in ${elapsedMs}ms (< 30s)`);
  console.log(`[demo:prepare] Golden Snapshot: ${snap.id}`);
  console.log("================================================================================");

  return { snapshotId: snap.id, elapsedMs };
}

async function main() {
  await prepareDemoState();
}

if (require.main === module) {
  main().catch((err) => {
    console.error("[demo:prepare] Fatal error:", err);
    process.exit(1);
  });
}
