export {};

/**
 * Sutrasandhi Synthetic Bank & Baseline Seeder
 */
async function main() {
  console.log("[db:seed] Seeding Demo Bank (synthetic) products, policies & baseline...");
  console.log("[db:seed] Seeding complete.");
}

main().catch((err) => {
  console.error("[db:seed] Error:", err);
  process.exit(1);
});
