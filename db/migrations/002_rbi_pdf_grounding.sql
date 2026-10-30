-- 002: RBI PDF grounding store (part 2 of source verification).
-- Stores extracted text of genuine RBI PDFs fetched from source_url so that
-- synthetic corpus paragraphs can be mechanically grounded against them.
-- Additive only; safe to apply on existing databases.

CREATE TABLE IF NOT EXISTS rbi_pdf_pages (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  doc_key TEXT NOT NULL,
  page_no INTEGER NOT NULL,
  char_count INTEGER NOT NULL DEFAULT 0,
  text TEXT NOT NULL DEFAULT '',
  pdf_sha256 TEXT NOT NULL DEFAULT '',
  pdf_url TEXT NOT NULL DEFAULT '',
  extracted_at TEXT NOT NULL,
  UNIQUE(doc_key, page_no)
);

CREATE INDEX IF NOT EXISTS idx_rbi_pdf_pages_doc ON rbi_pdf_pages(doc_key);
