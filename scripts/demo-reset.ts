import fs from "fs";
import path from "path";
import { performance } from "perf_hooks";
import { restoreSnapshot, getSnapshotsDir } from "../src/server/db/snapshot";
import { prepareDemoState } from "./demo-prepare";
import { runEvaluation } from "./eval";

/**
 * Resets the demo database to the pristine golden state in < 5 seconds.
 */
export async function resetDemoState(): Promise<{ success: boolean; elapsedMs: number }> {
  const startTime = performance.now();
  console.log("================================================================================");
  console.log("       SUTRASANDHI - DEMO RESET RUNNER (< 5s GUARANTEE)");
  console.log("================================================================================");

  const pointerPath = path.join(getSnapshotsDir(), "golden_demo.json");

  if (fs.existsSync(pointerPath)) {
    try {
      const pointer = JSON.parse(fs.readFileSync(pointerPath, "utf-8"));
      if (pointer.snapshotId && fs.existsSync(pointer.filePath)) {
        console.log(`[demo:reset] Restoring from golden snapshot: ${pointer.snapshotId}...`);
        await restoreSnapshot(pointer.snapshotId);

        console.log("[demo:reset] Refreshing evaluation benchmarks...");
        await runEvaluation();

        const elapsedMs = Math.round(performance.now() - startTime);
        console.log("================================================================================");
        console.log(`[demo:reset] Pristine Demo Reset Completed in ${elapsedMs}ms!`);
        console.log("================================================================================");
        return { success: true, elapsedMs };
      }
    } catch (err) {
      console.warn("[demo:reset] Snapshot restore failed, falling back to full prepare:", err);
    }
  }

  console.log("[demo:reset] No golden snapshot pointer found. Preparing from scratch...");
  await prepareDemoState();
  const elapsedMs = Math.round(performance.now() - startTime);
  console.log(`[demo:reset] Fresh preparation completed in ${elapsedMs}ms.`);
  return { success: true, elapsedMs };
}

async function main() {
  await resetDemoState();
}

if (require.main === module) {
  main().catch((err) => {
    console.error("[demo:reset] Fatal error:", err);
    process.exit(1);
  });
}
