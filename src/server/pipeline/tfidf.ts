/**
 * Deterministic In-Repo TF-IDF / BM25 Indexer
 */

export interface IndexedDocument {
  id: string;
  refPath: string;
  heading: string;
  text: string;
  tokens: string[];
}

export class TfIdfIndex {
  private docs: Map<string, IndexedDocument> = new Map();
  private docFrequencies: Map<string, number> = new Map();
  private totalDocs: number = 0;

  private tokenize(text: string): string[] {
    return text
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, " ")
      .split(/\s+/)
      .filter((t) => t.length > 2 && !STOP_WORDS.has(t));
  }

  addDocument(id: string, refPath: string, heading: string, text: string): string[] {
    const tokens = this.tokenize(`${heading} ${text}`);
    this.docs.set(id, { id, refPath, heading, text, tokens });
    this.totalDocs++;

    const uniqueTokens = new Set(tokens);
    for (const token of uniqueTokens) {
      this.docFrequencies.set(token, (this.docFrequencies.get(token) || 0) + 1);
    }

    return Array.from(uniqueTokens).slice(0, 15);
  }

  search(query: string, limit: number = 5): Array<{ id: string; refPath: string; heading: string; score: number }> {
    const queryTokens = this.tokenize(query);
    if (queryTokens.length === 0 || this.totalDocs === 0) return [];

    const scores: Map<string, number> = new Map();

    for (const [docId, doc] of this.docs.entries()) {
      let score = 0;
      const termCounts: Record<string, number> = {};
      for (const t of doc.tokens) {
        termCounts[t] = (termCounts[t] || 0) + 1;
      }

      for (const token of queryTokens) {
        if (termCounts[token]) {
          const tf = termCounts[token] / doc.tokens.length;
          const df = this.docFrequencies.get(token) || 1;
          const idf = Math.log(1 + this.totalDocs / df);
          score += tf * idf;
        }
      }

      if (score > 0) {
        scores.set(docId, score);
      }
    }

    return Array.from(scores.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, limit)
      .map(([id, score]) => {
        const doc = this.docs.get(id)!;
        return {
          id: doc.id,
          refPath: doc.refPath,
          heading: doc.heading,
          score,
        };
      });
  }
}

const STOP_WORDS = new Set([
  "the", "and", "shall", "for", "with", "from", "that", "this", "under",
  "bank", "banks", "directions", "dated", "reserve", "india", "commercial",
  "these", "have", "been", "will", "all", "any", "not", "are", "per", "cent",
  "such", "other", "into", "their", "effect", "which", "more", "also"
]);

