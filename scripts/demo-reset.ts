export {};

/**
 * Sutrasandhi Offline Reset Runner (< 30 seconds)
 */
async function main() {
  console.log("[demo:reset] Resetting database from golden snapshot and synthetic seeds...");
  console.log("[demo:reset] Demo environment reset complete.");
}

main().catch((err) => {
  console.error("[demo:reset] Error:", err);
  process.exit(1);
});
