import { describe, it, expect } from "vitest";
import { TfIdfIndex } from "../src/server/pipeline/tfidf";
import { runIngestion } from "../src/server/pipeline/ingest";
import { getSupabase } from "../src/server/db/supabase";

describe("Step 3 Ingestion & TF-IDF Indexing Tests", () => {
  it("builds a TF-IDF index and retrieves relevant sections with cosine similarity", () => {
    const index = new TfIdfIndex();
    index.addDocument("sec-1", "Section 4", "Expected Credit Loss Staging", "Banks shall classify performing financial instruments under Stage 1 or Stage 2.");
    index.addDocument("sec-2", "Section 5", "Standard Incurred Loss Provisioning", "Standard assets shall carry a provision of 0.40 per cent across commercial lending.");

    const eclResults = index.search("ecl staging");
    expect(eclResults.length).toBeGreaterThan(0);
    expect(eclResults[0].id).toBe("sec-1");

    const provResults = index.search("provision standard 0.40");
    expect(provResults.length).toBeGreaterThan(0);
    expect(provResults[0].id).toBe("sec-2");
  });

  it("ingests the full RBI corpus into P1 -> cp1 -> cp2 hierarchy idempotently", async () => {
    const result1 = await runIngestion();
    expect(result1.documentsProcessed).toBe(7);
    expect(result1.sectionsIndexed).toBeGreaterThanOrEqual(10);
    expect(result1.paragraphsIngested).toBeGreaterThanOrEqual(30);

    const supabase = getSupabase();
    const { count: docCount } = await supabase.from("reg_documents").select("*", { count: "exact", head: true });
    const { count: sectionCount } = await supabase.from("reg_sections").select("*", { count: "exact", head: true });
    const { count: paraCount } = await supabase.from("reg_paragraphs").select("*", { count: "exact", head: true });

    expect(docCount).toBeGreaterThanOrEqual(7);
    expect(sectionCount).toBeGreaterThanOrEqual(10);
    expect(paraCount).toBeGreaterThanOrEqual(30);

    // Re-running ingestion is idempotent
    const result2 = await runIngestion();
    expect(result2.documentsProcessed).toBe(7);
    const { count: docCount2 } = await supabase.from("reg_documents").select("*", { count: "exact", head: true });
    expect(docCount2).toBe(docCount);
  }, 60000);
});
