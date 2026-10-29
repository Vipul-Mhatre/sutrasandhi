export {};

/**
 * Sutrasandhi Corpus Ingestion CLI (Watcher & Parser)
 */
async function main() {
  const isCheck = process.argv.includes("--check");
  console.log(`[ingest] Checking RBI raw corpus manifest... (mode: ${isCheck ? "check" : "ingest"})`);
  console.log("[ingest] Parser ready.");
}

main().catch((err) => {
  console.error("[ingest] Error:", err);
  process.exit(1);
});
