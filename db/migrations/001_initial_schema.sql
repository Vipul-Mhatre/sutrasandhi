-- ====================================================================
-- Sutrasandhi Migration 001: Initial Schema
-- Regulatory Hierarchy (P1 -> cp1 -> cp2), Org Topology,
-- Pipeline DAG State, Alerts, Immutable Audit Chain, Snapshots, LLM Cache
-- ====================================================================

-- --------------------------------------------------------------------
-- 1. Regulatory Hierarchy (P1 -> cp1 (v1..v3) -> cp2)
-- --------------------------------------------------------------------

-- Top-level Regulatory Pillars / Master Direction domains (P1)
CREATE TABLE IF NOT EXISTS reg_pillars (
  id TEXT PRIMARY KEY,
  key TEXT UNIQUE NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  provenance TEXT NOT NULL DEFAULT 'official'
);

-- Versioned Regulatory Instruments / Master Directions (cp1 root documents, v1, v2, v3)
CREATE TABLE IF NOT EXISTS reg_documents (
  id TEXT PRIMARY KEY,
  pillar_id TEXT NOT NULL REFERENCES reg_pillars(id),
  key TEXT UNIQUE NOT NULL,
  version_label TEXT NOT NULL, -- e.g. 'v1', 'v2', 'v3'
  title TEXT NOT NULL,
  rbi_ref TEXT NOT NULL,
  kind TEXT NOT NULL DEFAULT 'directions', -- 'directions' | 'circular' | 'draft' | 'repeal' | 'amendment'
  issued_date TEXT NOT NULL, -- ISO 'YYYY-MM-DD'
  effective_date TEXT,      -- ISO 'YYYY-MM-DD' or NULL if unresolved
  source_url TEXT,
  local_path TEXT,
  sha256 TEXT NOT NULL,
  parse_quality_json TEXT,  -- JSON: { paragraphsCount, pagesCount, missingSections: [] }
  provenance TEXT NOT NULL DEFAULT 'official'
);

-- Chapters (cp1) and Sub-clauses / Sections (cp2)
CREATE TABLE IF NOT EXISTS reg_sections (
  id TEXT PRIMARY KEY,
  doc_id TEXT NOT NULL REFERENCES reg_documents(id) ON DELETE CASCADE,
  parent_section_id TEXT REFERENCES reg_sections(id),
  level TEXT NOT NULL CHECK(level IN ('cp1', 'cp2')), -- cp1: Chapter/Part, cp2: Section/Subclause
  ref_path TEXT NOT NULL, -- e.g. 'Chapter II' or 'Section 4(1)'
  heading TEXT NOT NULL,
  summary_text TEXT,
  summary_evidence_span TEXT,
  summary_status TEXT NOT NULL DEFAULT 'pending', -- 'verified' | 'flagged' | 'pending'
  tfidf_terms_json TEXT, -- JSON: ['ecl', 'provisioning', 'stage1']
  provenance TEXT NOT NULL DEFAULT 'official'
);

-- Granular Paragraphs
CREATE TABLE IF NOT EXISTS reg_paragraphs (
  id TEXT PRIMARY KEY,
  doc_id TEXT NOT NULL REFERENCES reg_documents(id) ON DELETE CASCADE,
  section_id TEXT REFERENCES reg_sections(id) ON DELETE SET NULL,
  ref_path TEXT NOT NULL, -- e.g. 'Para 4(1)(a)'
  text TEXT NOT NULL,
  page INTEGER NOT NULL,
  char_start INTEGER NOT NULL,
  char_end INTEGER NOT NULL,
  is_table INTEGER NOT NULL DEFAULT 0,
  provenance TEXT NOT NULL DEFAULT 'official'
);

CREATE INDEX IF NOT EXISTS idx_reg_para_doc_ref ON reg_paragraphs(doc_id, ref_path);

-- Circular Lineage Relations between Documents / Paragraphs
CREATE TABLE IF NOT EXISTS reg_relations (
  id TEXT PRIMARY KEY,
  src_doc_id TEXT NOT NULL REFERENCES reg_documents(id) ON DELETE CASCADE,
  src_para_id TEXT REFERENCES reg_paragraphs(id) ON DELETE SET NULL,
  rel_type TEXT NOT NULL CHECK(rel_type IN ('repeals', 'replaces', 'amends', 'refers_to')),
  target_raw TEXT NOT NULL,
  target_doc_id TEXT REFERENCES reg_documents(id) ON DELETE SET NULL,
  target_para_ref TEXT,
  effective_date TEXT,
  evidence_span TEXT NOT NULL,
  savings_clause_span TEXT,
  status TEXT NOT NULL DEFAULT 'verified' CHECK(status IN ('verified', 'flagged', 'rejected', 'confirmed')),
  extractor TEXT NOT NULL DEFAULT 'regex' CHECK(extractor IN ('regex', 'llm', 'human')),
  model_confidence REAL,
  provenance TEXT NOT NULL DEFAULT 'official'
);

CREATE INDEX IF NOT EXISTS idx_reg_relations_dates ON reg_relations(src_doc_id, target_doc_id, effective_date);

-- Regulatory Change Events
CREATE TABLE IF NOT EXISTS reg_change_events (
  id TEXT PRIMARY KEY,
  key TEXT UNIQUE NOT NULL,
  title TEXT NOT NULL,
  pillar_id TEXT REFERENCES reg_pillars(id),
  primary_effective_date TEXT NOT NULL,
  summary TEXT,
  status TEXT NOT NULL DEFAULT 'active',
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS change_event_documents (
  event_id TEXT NOT NULL REFERENCES reg_change_events(id) ON DELETE CASCADE,
  doc_id TEXT NOT NULL REFERENCES reg_documents(id) ON DELETE CASCADE,
  role TEXT NOT NULL DEFAULT 'primary', -- 'primary' | 'repealed' | 'amendment'
  PRIMARY KEY (event_id, doc_id)
);

-- Normative Obligations Registry
CREATE TABLE IF NOT EXISTS obligations (
  id TEXT PRIMARY KEY,
  doc_id TEXT NOT NULL REFERENCES reg_documents(id) ON DELETE CASCADE,
  section_id TEXT REFERENCES reg_sections(id),
  para_id TEXT REFERENCES reg_paragraphs(id),
  obligation_key TEXT UNIQUE NOT NULL,
  modality TEXT NOT NULL, -- 'shall' | 'must' | 'required' | 'should'
  subject_role TEXT NOT NULL, -- 'Commercial Banks' | 'Board of Directors'
  requirement_summary TEXT NOT NULL,
  parameters_json TEXT NOT NULL DEFAULT '[]', -- JSON: [{ name, value, unit, quoted_span }]
  applies_to TEXT NOT NULL,
  effective_from TEXT,
  deadline TEXT,
  repealed_on TEXT,
  quoted_span TEXT NOT NULL,
  is_verified INTEGER NOT NULL DEFAULT 1,
  provenance TEXT NOT NULL DEFAULT 'official'
);

-- Paragraph Alignments (v1 vs v2 diff)
CREATE TABLE IF NOT EXISTS para_alignments (
  id TEXT PRIMARY KEY,
  base_doc_id TEXT NOT NULL REFERENCES reg_documents(id),
  base_para_id TEXT REFERENCES reg_paragraphs(id),
  target_doc_id TEXT NOT NULL REFERENCES reg_documents(id),
  target_para_id TEXT REFERENCES reg_paragraphs(id),
  alignment_type TEXT NOT NULL CHECK(alignment_type IN ('unchanged', 'modified', 'added', 'removed', 'moved', 'split', 'merged')),
  change_class TEXT CHECK(change_class IN ('threshold', 'deadline', 'scope', 'definition', 'procedure', 'reporting', 'clarification', 'other')),
  similarity_score REAL NOT NULL,
  before_span TEXT,
  after_span TEXT,
  diff_summary TEXT,
  verified INTEGER NOT NULL DEFAULT 1
);

-- Patch Consolidation Ops
CREATE TABLE IF NOT EXISTS patch_ops (
  id TEXT PRIMARY KEY,
  amendment_doc_id TEXT NOT NULL REFERENCES reg_documents(id),
  target_doc_id TEXT NOT NULL REFERENCES reg_documents(id),
  target_para_id TEXT REFERENCES reg_paragraphs(id),
  op_type TEXT NOT NULL CHECK(op_type IN ('substitute', 'insert', 'delete')),
  old_text TEXT,
  new_text TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'verified' CHECK(status IN ('verified', 'needs_review', 'applied')),
  verified INTEGER NOT NULL DEFAULT 1
);

-- --------------------------------------------------------------------
-- 2. Synthetic Institution & Product/Policy Version Graph
-- --------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS org_profiles (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  institution_type TEXT NOT NULL,
  currency TEXT NOT NULL DEFAULT 'INR',
  loan_book_size_cr REAL NOT NULL,
  car_ratio REAL NOT NULL,
  provenance TEXT NOT NULL DEFAULT 'synthetic'
);

CREATE TABLE IF NOT EXISTS products (
  id TEXT PRIMARY KEY,
  org_id TEXT NOT NULL REFERENCES org_profiles(id),
  code TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  division TEXT NOT NULL,
  is_negative_control INTEGER NOT NULL DEFAULT 0,
  expected_unaffected INTEGER NOT NULL DEFAULT 0,
  exposure_book_cr REAL NOT NULL DEFAULT 0,
  provenance TEXT NOT NULL DEFAULT 'synthetic'
);

CREATE TABLE IF NOT EXISTS processes (
  id TEXT PRIMARY KEY,
  org_id TEXT NOT NULL REFERENCES org_profiles(id),
  code TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  owner_role TEXT NOT NULL,
  frequency TEXT NOT NULL,
  provenance TEXT NOT NULL DEFAULT 'synthetic'
);

CREATE TABLE IF NOT EXISTS modules (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  category TEXT NOT NULL, -- 'Core Banking' | 'Lending' | 'Finance GL' | 'Regulatory Studio'
  description TEXT,
  provenance TEXT NOT NULL DEFAULT 'synthetic'
);

CREATE TABLE IF NOT EXISTS owners (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  role_title TEXT NOT NULL,
  email TEXT NOT NULL,
  provenance TEXT NOT NULL DEFAULT 'synthetic'
);

-- Internal Policies (P1 internal domain)
CREATE TABLE IF NOT EXISTS policies (
  id TEXT PRIMARY KEY,
  code TEXT UNIQUE NOT NULL,
  title TEXT NOT NULL,
  pillar_id TEXT REFERENCES reg_pillars(id),
  description TEXT,
  provenance TEXT NOT NULL DEFAULT 'synthetic'
);

-- Policy Versions (v1.0, v1.1, v2.0, v3.0)
CREATE TABLE IF NOT EXISTS policy_versions (
  id TEXT PRIMARY KEY,
  policy_id TEXT NOT NULL REFERENCES policies(id) ON DELETE CASCADE,
  version_label TEXT NOT NULL, -- 'v1.0', 'v1.1', 'v2.0', 'v3.0'
  effective_date TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'approved' CHECK(status IN ('draft', 'in_review', 'approved', 'superseded')),
  redline_diff_summary TEXT,
  provenance TEXT NOT NULL DEFAULT 'synthetic',
  UNIQUE(policy_id, version_label)
);

-- Policy Version Graph Edges (supports direct, skip-version, multi-parent)
CREATE TABLE IF NOT EXISTS policy_version_edges (
  id TEXT PRIMARY KEY,
  parent_version_id TEXT NOT NULL REFERENCES policy_versions(id) ON DELETE CASCADE,
  child_version_id TEXT NOT NULL REFERENCES policy_versions(id) ON DELETE CASCADE,
  edge_type TEXT NOT NULL CHECK(edge_type IN ('derived_from', 'merged_from', 'supersedes')),
  provenance TEXT NOT NULL DEFAULT 'synthetic'
);

CREATE TABLE IF NOT EXISTS policy_sections (
  id TEXT PRIMARY KEY,
  version_id TEXT NOT NULL REFERENCES policy_versions(id) ON DELETE CASCADE,
  parent_section_id TEXT REFERENCES policy_sections(id),
  level TEXT NOT NULL CHECK(level IN ('cp1', 'cp2')),
  ref_path TEXT NOT NULL, -- e.g. 'Section 3.2'
  heading TEXT NOT NULL,
  text_body TEXT NOT NULL,
  summary TEXT,
  provenance TEXT NOT NULL DEFAULT 'synthetic'
);

CREATE TABLE IF NOT EXISTS bindings (
  id TEXT PRIMARY KEY,
  product_id TEXT REFERENCES products(id),
  process_id TEXT REFERENCES processes(id),
  policy_id TEXT REFERENCES policies(id),
  module_id TEXT REFERENCES modules(id),
  pillar_id TEXT REFERENCES reg_pillars(id)
);

-- --------------------------------------------------------------------
-- 3. Workflow, Admin Pipeline, Alerts, Audit & Snapshots
-- --------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS impact_links (
  id TEXT PRIMARY KEY,
  event_id TEXT REFERENCES reg_change_events(id),
  obligation_id TEXT NOT NULL REFERENCES obligations(id),
  layer TEXT NOT NULL CHECK(layer IN ('policy', 'process', 'system')),
  target_type TEXT NOT NULL, -- 'policy_section' | 'process' | 'module'
  target_id TEXT NOT NULL,
  relation TEXT NOT NULL CHECK(relation IN ('must_update', 'must_review', 'no_impact')),
  gap_summary TEXT NOT NULL,
  old_span TEXT,
  new_span TEXT,
  model_confidence REAL NOT NULL DEFAULT 0.85,
  is_confirmed INTEGER NOT NULL DEFAULT 0,
  confirmed_by TEXT,
  confirmed_at TEXT,
  is_negative_control_violation INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS assessments (
  id TEXT PRIMARY KEY,
  event_id TEXT NOT NULL REFERENCES reg_change_events(id),
  title TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'draft' CHECK(status IN ('draft', 'in_review', 'approved', 'remediation', 'verified', 'closed')),
  severity_score REAL NOT NULL DEFAULT 0,
  severity_tier TEXT NOT NULL DEFAULT 'medium',
  portfolio_exposure_json TEXT, -- JSON: [{ bucket, bookSize, currentRate, proposedRate, deltaCr }]
  approved_by_name TEXT,
  approved_by_role TEXT,
  approved_at TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS remediation_items (
  id TEXT PRIMARY KEY,
  assessment_id TEXT NOT NULL REFERENCES assessments(id) ON DELETE CASCADE,
  impact_link_id TEXT REFERENCES impact_links(id),
  layer TEXT NOT NULL CHECK(layer IN ('policy', 'process', 'system')),
  title TEXT NOT NULL,
  owner_role TEXT NOT NULL,
  due_date TEXT NOT NULL,
  acceptance_criteria_json TEXT NOT NULL DEFAULT '[]', -- JSON: ['criterion 1', ...]
  status TEXT NOT NULL DEFAULT 'open' CHECK(status IN ('open', 'in_progress', 'evidence_submitted', 'verified', 'closed')),
  jira_ticket_json TEXT -- JSON: payload for Jira sync
);

CREATE TABLE IF NOT EXISTS evidence (
  id TEXT PRIMARY KEY,
  remediation_item_id TEXT NOT NULL REFERENCES remediation_items(id) ON DELETE CASCADE,
  evidence_type TEXT NOT NULL CHECK(evidence_type IN ('document_link', 'attestation', 'test_result', 'decision_note')),
  title TEXT NOT NULL,
  reference_uri TEXT NOT NULL,
  source_para_id TEXT REFERENCES reg_paragraphs(id),
  submitted_by TEXT NOT NULL,
  submitted_at TEXT NOT NULL,
  sha256 TEXT NOT NULL,
  verified_by TEXT,
  verified_at TEXT
);

-- Cryptographic Append-Only Audit Chain
CREATE TABLE IF NOT EXISTS audit_log (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  actor_name TEXT NOT NULL,
  actor_role TEXT NOT NULL,
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT NOT NULL,
  details_json TEXT NOT NULL DEFAULT '{}',
  timestamp TEXT NOT NULL,
  prev_hash TEXT NOT NULL,
  hash TEXT NOT NULL
);

-- SQLite Triggers that abort UPDATE / DELETE on audit_log
CREATE TRIGGER IF NOT EXISTS trg_audit_log_no_update
BEFORE UPDATE ON audit_log
BEGIN
  SELECT RAISE(ABORT, 'Audit log is append-only: updates are strictly forbidden.');
END;

CREATE TRIGGER IF NOT EXISTS trg_audit_log_no_delete
BEFORE DELETE ON audit_log
BEGIN
  SELECT RAISE(ABORT, 'Audit log is append-only: deletions are strictly forbidden.');
END;

-- Pipeline Runs for 4-Stage Parallel Orchestration
CREATE TABLE IF NOT EXISTS pipeline_runs (
  id TEXT PRIMARY KEY,
  change_event_id TEXT REFERENCES reg_change_events(id),
  status TEXT NOT NULL DEFAULT 'running' CHECK(status IN ('running', 'completed', 'failed', 'rolled_back')),
  stages_json TEXT NOT NULL DEFAULT '[]', -- Color-coded stages status
  snapshot_id TEXT,
  started_at TEXT NOT NULL,
  finished_at TEXT
);

-- Pipeline Structured Alerts (Low Auto-Fix vs High HITL Gate)
CREATE TABLE IF NOT EXISTS pipeline_alerts (
  id TEXT PRIMARY KEY,
  run_id TEXT REFERENCES pipeline_runs(id),
  step_number INTEGER NOT NULL,
  severity TEXT NOT NULL CHECK(severity IN ('low_auto', 'high_hitl')),
  title TEXT NOT NULL,
  what_can_be_done TEXT NOT NULL,
  plan_text TEXT NOT NULL,
  checklist_json TEXT NOT NULL DEFAULT '[]',
  status TEXT NOT NULL DEFAULT 'open' CHECK(status IN ('open', 'auto_resolved', 'hitl_approved', 'rolled_back')),
  approved_by TEXT,
  approved_at TEXT
);

-- Stable SQLite Snapshots
CREATE TABLE IF NOT EXISTS db_snapshots (
  id TEXT PRIMARY KEY,
  label TEXT NOT NULL,
  file_path TEXT NOT NULL,
  sha256 TEXT NOT NULL,
  created_at TEXT NOT NULL,
  created_by TEXT NOT NULL
);

-- --------------------------------------------------------------------
-- 4. Platform: Deterministic LLM Cache & Evaluation Storage
-- --------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS llm_cache (
  cache_key TEXT PRIMARY KEY, -- sha256(stage + promptVersion + model + system + user)
  stage TEXT NOT NULL,
  prompt_version TEXT NOT NULL,
  model TEXT NOT NULL,
  input_hash TEXT NOT NULL,
  output_json TEXT NOT NULL,
  tokens_input INTEGER NOT NULL DEFAULT 0,
  tokens_output INTEGER NOT NULL DEFAULT 0,
  latency_ms INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS eval_labels (
  id TEXT PRIMARY KEY,
  target_type TEXT NOT NULL, -- 'relation' | 'alignment' | 'obligation' | 'impact'
  target_id TEXT NOT NULL,
  is_positive INTEGER NOT NULL,
  labeled_by TEXT NOT NULL,
  labeled_at TEXT NOT NULL,
  notes TEXT
);

CREATE TABLE IF NOT EXISTS eval_runs (
  id TEXT PRIMARY KEY,
  git_sha TEXT NOT NULL,
  metrics_json TEXT NOT NULL,
  run_at TEXT NOT NULL
);

