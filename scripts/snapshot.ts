import { createSnapshot, restoreSnapshot, listSnapshots } from "../src/server/db/snapshot";

async function main() {
  const [action, arg] = process.argv.slice(2);

  if (action === "create") {
    const label = arg || "manual";
    console.log(`[db:snapshot] Creating snapshot with label: ${label}...`);
    const meta = await createSnapshot(label, "cli_user");
    console.log(`[db:snapshot] Snapshot created: ${meta.id} (SHA: ${meta.sha256.slice(0, 12)}...)`);
  } else if (action === "restore") {
    if (!arg) {
      console.error("[db:snapshot] Usage: npm run db:restore <snapshotId>");
      process.exit(1);
    }
    console.log(`[db:snapshot] Restoring snapshot: ${arg}...`);
    await restoreSnapshot(arg);
    console.log(`[db:snapshot] Snapshot ${arg} successfully restored.`);
  } else if (action === "list") {
    const list = await listSnapshots();
    console.log(`[db:snapshot] Found ${list.length} snapshots:`);
    for (const s of list) {
      console.log(` - ${s.id} [${s.createdAt}] ${s.label}`);
    }
  } else {
    console.log("Usage: tsx scripts/snapshot.ts <create|restore|list> [arg]");
  }
}

main().catch((err) => {
  console.error("[db:snapshot] Error:", err);
  process.exit(1);
});
