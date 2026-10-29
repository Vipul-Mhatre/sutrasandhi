export {};

/**
 * Sutrasandhi Relation & Obligation Extractor CLI
 */
async function main() {
  console.log("[extract] Extraction pipeline ready.");
}

main().catch((err) => {
  console.error("[extract] Error:", err);
  process.exit(1);
});
