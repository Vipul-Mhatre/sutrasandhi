import { runIngestion } from "../src/server/pipeline/ingest";

async function main() {
  const isCheck = process.argv.includes("--check");
  console.log(`[ingest] Starting RBI corpus ingestion (mode: ${isCheck ? "CHECK-ONLY" : "INGEST & INDEX"})...`);

  const result = await runIngestion({ checkOnly: isCheck });

  console.log("-------------------------------------------------------------------");
  console.log(`[ingest] Snapshot created: ${result.snapshotId}`);
  console.log(`[ingest] Documents Processed: ${result.documentsProcessed}`);
  console.log(`[ingest] Sections Indexed (cp1/cp2): ${result.sectionsIndexed}`);
  console.log(`[ingest] Paragraphs Ingested: ${result.paragraphsIngested}`);
  console.log("-------------------------------------------------------------------");
  console.log("Parse Quality Breakdown:");
  for (const rep of result.reports) {
    console.log(`  - [${rep.rbiRef}] ${rep.documentKey}: ${rep.totalChapters} chapters, ${rep.totalSections} sections, ${rep.totalParagraphs} paras | Score: ${rep.qualityScore * 100}%`);
  }
  console.log("-------------------------------------------------------------------");
  console.log("[ingest] Ingestion and TF-IDF indexing complete.");
}

main().catch((err) => {
  console.error("[ingest] Ingestion failed:", err);
  process.exit(1);
});
