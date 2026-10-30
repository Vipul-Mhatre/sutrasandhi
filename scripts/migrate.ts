/**
 * Sutrasandhi Migration Runner
 */
import { runMigrations } from "../src/server/db/migrate";

async function main() {
  console.log("[db:migrate] Running database migrations...");
  const count = await runMigrations();
  console.log(`[db:migrate] Successfully executed ${count} migrations.`);
}

main().catch((err) => {
  console.error("[db:migrate] Migration failed:", err);
  process.exit(1);
});

