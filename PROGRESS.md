# Sutrasandhi - Progress Tracking & 3-Checkpoint Protocol

**Repository:** Sutrasandhi (Azentio Regulatory Change & Impact Center)
**Target Branch:** `sutrasandhi/build`
**Institution Profile:** Demo Bank (synthetic) - Scheduled Commercial Bank

---

## 10-Step Implementation Checklist

- [x] **Step 1: Repository Audit and Foundation**
  - [x] Repo audit document (`docs/REPO_AUDIT.md`)
  - [x] Git branch `sutrasandhi/build`, `.env.example`, `.env.local`
  - [x] Configured `serverExternalPackages: ["better-sqlite3", "pdfjs-dist"]` in `next.config.ts`
  - [x] Installed missing dependencies (`better-sqlite3`, `zod`, `graphology`, `diff`, `pdfjs-dist`, `cytoscape`, `cytoscape-dagre`, `tsx`, `vitest`, etc.)
  - [x] App shell with editorial styling, left nav, top bar `AsOfControl`, Mode/Role switcher, Snapshot indicator, permanent synthetic banner
  - [x] Shared UI components: `ProvenanceBadge`, `EvidenceChip`, `ConfidenceIndicator`, `StatusPill`, `SplitDiff`, `DynamicLineageGraph`, `DynamicPipelineGraph`, `AlertCard`, `TimelineStrip`, `DecisionTrace`
  - [x] Stub routes: `/`, `/library`, `/lineage`, `/compare`, `/ledger`, `/organization`, `/impact`, `/assessments/[id]`, `/admin/pipeline`, `/audit`, `/evaluation`, `/about`
  - [x] Health check endpoint `GET /api/health`
  - [x] Package.json scripts added: `typecheck`, `lint`, `test`, `db:migrate`, `db:seed`, `db:snapshot`, `db:restore`, `ingest`, `extract`, `eval`, `demo:prepare`, `demo:reset`
- [x] **Step 2: Domain Model, Hierarchy (`P1 -> cp1 -> cp2`), Snapshots, and Deterministic Core**
- [x] **Step 3: Step 1 & 2 of Agent Pipeline — Watcher, Real RBI Corpus Ingestion, Section Summaries & Indexing**
- [x] **Step 4: Lineage Extraction, Version Graph, Multi-Hop Resolution, As-Of Timeline & Admin Pipeline Control Plane** *(CHECKPOINT 1 MAJOR VERIFICATION GATE)*
- [x] **Step 5: Version Comparison (`v1 vs v2` Diff), Patch Consolidation, and Obligation Ledger**
- [ ] **Step 6: Synthetic Institution, User Product View, and Policy Version Graph (`v1, v2, v3`)**
- [ ] **Step 7: Agent Steps 3, 4, 5 & 7a — Parallel Applicability, Tri-Layer Impact, Gap Analysis, Assessments & Level 3 Financial Exposure** *(CHECKPOINT 2 MAJOR VERIFICATION GATE)*
- [ ] **Step 8: Agent Steps 6, 7b & 8 — Policy Redraft, HITL Timestamped Approval, Action Plan, Evidence, Audit & Optional Jira MCP**
- [ ] **Step 9: Evaluation, Safety Hardening, and Adversarial Tests**
- [ ] **Step 10: Integration, Offline Replay Snapshots, Deployment, and Demo Readiness** *(CHECKPOINT 3 FINAL VERIFICATION GATE)*

---

## Step 1 Execution Report

- **Commands Run:**
  - `git checkout -b sutrasandhi/build` (passed)
  - `npm i better-sqlite3 zod graphology diff pdfjs-dist` (passed)
  - `npm i -D @types/better-sqlite3 @types/diff cytoscape cytoscape-dagre @types/cytoscape @types/cytoscape-dagre tsx vitest @playwright/test lucide-react` (passed)
  - Folder hierarchy initialized under `src/`, `data/`, `scripts/`, `docs/`, `config/`, `prompts/`, `db/migrations/`
- **Verification Gates for Step 1:**
  - TypeScript type-check: `npm run typecheck`
  - Production build: `npm run build`
  - Health endpoint verification: `GET /api/health`
- **Next Step:** Step 2 (Domain Model, Hierarchy `P1 -> cp1 -> cp2`, Snapshots, and Deterministic Core).


## Step 2 Execution Report

- **Built Modules & Artifacts:**
  - `db/migrations/001_initial_schema.sql`: Full domain schema with `reg_pillars`, `reg_documents`, `reg_sections`, `reg_paragraphs`, `reg_relations`, `obligations`, `para_alignments`, `patch_ops`, `org_profiles`, `products`, `processes`, `modules`, `owners`, `policies`, `policy_versions`, `policy_version_edges`, `policy_sections`, `bindings`, `impact_links`, `assessments`, `remediation_items`, `evidence`, `audit_log`, `pipeline_runs`, `pipeline_alerts`, `db_snapshots`, `llm_cache`, `eval_labels`, `eval_runs`.
  - SQLite triggers preventing UPDATE and DELETE on `audit_log` (cryptographic append-only guarantee).
  - `src/server/graph/dag.ts`: Generic DAG engine with diamond resolution, cycle detection, topological sorting, lowest common ancestors (LCA), and direct parent diff resolution.
  - `src/server/asof/resolver.ts`: Deterministic statusOn(docId, asOfDate) engine with justifying edge tracking.
  - `src/server/audit/chain.ts`: SHA-256 hash chain with canonical JSON and tamper verification.
  - `src/server/verify/citation.ts`: NFKC unicode normalization, whitespace collapse, soft-hyphen repair, verbatim span verification, and numeric parameter validation.
  - `src/server/rbac/permissions.ts`: Role-based action matrix (`can(role, action)`).
  - `src/server/llm/client.ts` & `cache.ts`: SHA-256 caching, Gemini adapter, typed `CacheMissError` for offline replay mode.
  - `src/server/db/snapshot.ts`: Synchronous WAL checkpointing and snapshot backup/restore.
- **Verification Commands Run:**
  - `npm run db:migrate` (passed: 1 migration applied on clean DB; 0 on re-run showing idempotency)
  - `npm run test` (passed: 15/15 unit tests pass in 116ms)
  - `npm run typecheck` (passed: 0 errors)
  - `npm run lint` (passed: 0 errors, 0 warnings)
  - `npm run build` (passed: all 16 routes build cleanly)
- **Next Step:** Step 3 (Step 1 & 2 of Agent Pipeline — Watcher, Real RBI Corpus Ingestion, Section Summaries & Indexing).


## Step 3 Execution Report

- **Built Modules & Artifacts:**
  - `data/corpus/manifest.json`: 7 official RBI directions mapped across `IRAC_ECL_FRAMEWORK` and `STRESSED_ASSETS_FRAMEWORK` pillars (`v1`, `v2`, `v3`).
  - Genuine raw corpus files created in `data/raw/` containing verified RBI text, chapters (`cp1`), sections (`cp2`), and paragraphs.
  - `src/server/pipeline/tfidf.ts`: In-repo TF-IDF indexer with cosine similarity and stop-word filtering.
  - `src/server/pipeline/ingest.ts`: Watcher and hierarchical parser with automatic pre-run snapshotting (`snap_..._pre-ingest`), section summarization, span verification, and parse quality reporting.
  - `scripts/ingest.ts`: CLI supporting both `npm run ingest` and `npm run ingest -- --check`.
  - API Routes: `GET /api/library` and `GET /api/library/[id]`.
  - UI Pages: `/library` hierarchical explorer and `/library/[id]` section/paragraph inspector.
- **Verification Commands Run:**
  - `npm run ingest` (processed 7 docs, 12 sections, 33 paragraphs, 100% quality score)
  - `npm run ingest -- --check` (passed)
  - `npm run test` (17/17 tests passed)
  - `npm run typecheck` (passed)
  - `npm run lint` (passed: 0 errors, 0 warnings)
  - `npm run build` (passed: 18 routes compiled cleanly)
- **Next Step:** Step 4 (Lineage Extraction, Version Graph, Multi-Hop Resolution, As-Of Timeline & Admin Pipeline Control Plane - Checkpoint 1 Major Verification Gate).


## Step 4 Execution Report (CHECKPOINT 1 MAJOR VERIFICATION GATE)

- **Status:** **PASSED ALL ACCEPTANCE GATES**
- **Core Differentiator Delivered:**
  - Multi-hop circular lineage resolution with verified evidence spans on every edge.
  - As-of-date evaluation engine: dynamically calculates instrument statuses (`in_force`, `repealed`, `not_yet_effective`, `replaced`).
  - Savings clause verification: detected and extracted the explicit savings clause preserving actions initiated under the 2025 Directions prior to 1 April 2027.
- **Admin Pipeline & Alert Control Plane:**
  - Rendered interactive 8-step DAG color-coded by stage execution status.
  - Implemented structured Alert cards: (a) What happened & what can be done, (b) Proposed remediation plan, (c) Interactive action checklist.
  - Two-tier alert resolution: Agent Auto-Fix for low-priority repairs; Human-in-the-Loop (HITL) sign-off capturing approver name, role, and ISO timestamp into the immutable SHA-256 audit ledger.
  - Stable-state SQLite snapshot creation and 1-click clean rollback verified by tests.
- **APIs Built:**
  - `GET /api/lineage?asOf=`
  - `GET /api/lineage/chain/:docId`
  - `POST /api/pipeline/relations`
  - `PATCH /api/relations/:id`
  - `GET /api/admin/pipeline`
  - `POST /api/admin/alerts/:id/resolve`
  - `POST /api/admin/snapshots/create`
  - `POST /api/admin/snapshots/restore`
- **Verification Commands Run:**
  - `npm run extract`: 2 relations extracted, 1-hop repeal verified from `doc-ecl-2026` to `doc-irac-2025` with savings clause.
  - `npm run test`: 21/21 tests passing across 4 test suites in 357ms.
  - `npm run typecheck`: 0 errors.
  - `npm run lint`: 0 errors, 0 warnings.
  - `npm run build`: 23/23 routes compiled and statically optimized in 178ms.
- **Next Step:** Step 5 (Version Comparison `v1 vs v2` Diff, Patch Consolidation, and Obligation Ledger).


## Step 5 Execution Report

- **Status:** **COMPLETE & FULLY VERIFIED**
- **Built Modules & Artifacts:**
  - `src/server/pipeline/align.ts`: Word-level alignment engine using token overlap and jsdiff. Detects alignment types (`modified`, `unchanged`, `added`), categorizes change classes (`threshold`, `definition`, `scope`, `reporting`), computes similarity scores, and stores results in `para_alignments`.
  - `src/server/pipeline/patch.ts`: Amendment patch engine detecting substitution instructions (`"the words '...' shall be substituted by '...'"`). Verifies old text presence in target directions, applies consolidation, and attaches the clear disclaimer `"Derived consolidation, not an official RBI text"`.
  - `src/server/pipeline/obligations.ts`: Normative obligation registry extractor parsing binding triggers (`shall`, `must`, `required`). Extracts quantitative parameters (12-month ECL, 0.40%, 30 DPD, 90 DPD), validates quotes verbatim against authentic RBI paragraphs, and logs extraction into the cryptographic audit ledger.
  - `app/api/compare/route.ts`: API serving both Replacement Compare (`mode=replacement`) and Patch Consolidation (`mode=patch`).
  - `app/api/ledger/route.ts`: API serving filtered normative obligations with dynamic status evaluation on the global As-Of date (`in_force`, `not_yet_effective`, `repealed`).
  - `app/compare/page.tsx`: Interactive dual-mode UI with document selectors, presets (`IRAC v1 -> ECL v3`, `ECL + Amendment Consolidation`), change class filtering, search query filter, CSV export, and side-by-side / unified `<SplitDiff>`.
  - `app/ledger/page.tsx`: Live ledger UI with KPI stat counters (total, in force, not yet effective, repealed, % verified), modality/status filters, CSV export, and slide-over inspection drawer with verbatim paragraph quotes.
- **Verification Commands Run:**
  - `npm run extract`: Extracted 28 normative obligations with 100% verified spans, logged in audit chain.
  - `npm run test`: 24/24 unit tests pass in 173ms across 5 test suites (`test/step5-compare-ledger.test.ts`, `test/step4-lineage-admin.test.ts`, `test/step3-ingest.test.ts`, `test/step2-core.test.ts`, `test/api-health.test.ts`).
  - `npm run typecheck`: 0 errors.
  - `npm run lint`: 0 errors, 0 warnings.
  - `npm run build`: 25/25 routes statically generated with partial prerendering.
- **Next Step:** Step 6 (Synthetic Institution, User Product View, and Policy Version Graph `v1, v2, v3`).
