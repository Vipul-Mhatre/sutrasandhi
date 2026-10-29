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
- [ ] **Step 2: Domain Model, Hierarchy (`P1 -> cp1 -> cp2`), Snapshots, and Deterministic Core**
- [ ] **Step 3: Step 1 & 2 of Agent Pipeline — Watcher, Real RBI Corpus Ingestion, Section Summaries & Indexing**
- [ ] **Step 4: Lineage Extraction, Version Graph, Multi-Hop Resolution, As-Of Timeline & Admin Pipeline Control Plane** *(CHECKPOINT 1 MAJOR VERIFICATION GATE)*
- [ ] **Step 5: Version Comparison (`v1 vs v2` Diff), Patch Consolidation, and Obligation Ledger**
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
