import { extractAndStoreRelations, resolveChain } from "../src/server/pipeline/relations";
import { extractAndStoreObligations } from "../src/server/pipeline/obligations";

async function main() {
  console.log("[extract] Running relation candidate detection and target resolution...");
  const stats = await extractAndStoreRelations();
  console.log(`[extract] Relations extracted: ${stats.totalRelations} (Flagged/Unresolved: ${stats.flaggedCount})`);

  console.log("[extract] Extracting normative obligations (shall/must/required)...");
  const oblStats = await extractAndStoreObligations();
  console.log(`[extract] Obligations extracted: ${oblStats.totalExtracted} (Verified: ${oblStats.verifiedCount})`);

  console.log("[extract] Resolving multi-hop chain for 2026 ECL Directions (doc-ecl-2026)...");
  const chain = await resolveChain("doc-ecl-2026");
  console.log(`[extract] Chain resolved: ${chain.totalHops} hops, Savings Clause Found: ${chain.savingsClauseFound}`);
  for (const h of chain.hops) {
    console.log(`  - Hop ${h.hopNumber}: ${h.sourceRef} --(${h.relType})--> ${h.targetRef} [Eff: ${h.effectiveDate || "Immediate"}]`);
  }
}

main().catch((err) => {
  console.error("[extract] Extraction failed:", err);
  process.exit(1);
});
