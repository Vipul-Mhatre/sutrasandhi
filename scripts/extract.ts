import { extractAndStoreRelations, resolveChain } from "../src/server/pipeline/relations";

async function main() {
  console.log("[extract] Running relation candidate detection and target resolution...");
  const stats = extractAndStoreRelations();
  console.log(`[extract] Relations extracted: ${stats.totalRelations} (Flagged/Unresolved: ${stats.flaggedCount})`);

  console.log("[extract] Resolving multi-hop chain for 2026 ECL Directions (doc-ecl-2026)...");
  const chain = resolveChain("doc-ecl-2026");
  console.log(`[extract] Chain resolved: ${chain.totalHops} hops, Savings Clause Found: ${chain.savingsClauseFound}`);
  for (const h of chain.hops) {
    console.log(`  - Hop ${h.hopNumber}: ${h.sourceRef} --(${h.relType})--> ${h.targetRef} [Eff: ${h.effectiveDate || "Immediate"}]`);
  }
}

main().catch((err) => {
  console.error("[extract] Extraction failed:", err);
  process.exit(1);
});
