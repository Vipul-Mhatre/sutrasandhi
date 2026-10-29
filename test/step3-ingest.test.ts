import { describe, it, expect } from "vitest";
import { TfIdfIndex } from "../src/server/pipeline/tfidf";
import { runIngestion } from "../src/server/pipeline/ingest";
import { getDb } from "../src/server/db/connection";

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

  it("ingests the full RBI corpus into P1 -> cp1 -> cp2 hierarchy idempotently", () => {
    const result1 = runIngestion();
    expect(result1.documentsProcessed).toBe(7);
    expect(result1.sectionsIndexed).toBeGreaterThanOrEqual(10);
    expect(result1.paragraphsIngested).toBeGreaterThanOrEqual(30);

    const db = getDb();
    const docCount = db.prepare("SELECT COUNT(*) as count FROM reg_documents").get() as { count: number };
    const sectionCount = db.prepare("SELECT COUNT(*) as count FROM reg_sections").get() as { count: number };
    const paraCount = db.prepare("SELECT COUNT(*) as count FROM reg_paragraphs").get() as { count: number };

    expect(docCount.count).toBeGreaterThanOrEqual(7);
    expect(sectionCount.count).toBeGreaterThanOrEqual(10);
    expect(paraCount.count).toBeGreaterThanOrEqual(30);

    // Re-running ingestion is idempotent
    const result2 = runIngestion();
    expect(result2.documentsProcessed).toBe(7);
    const docCount2 = db.prepare("SELECT COUNT(*) as count FROM reg_documents").get() as { count: number };
    expect(docCount2.count).toBe(docCount.count);
  });
});
