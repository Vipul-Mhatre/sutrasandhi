# Sutrasandhi - Repository Audit

**Date:** 2026-10-30
**Auditor:** Principal Engineer & Autonomous Agent (Sutrasandhi Build Team)

---

## 1. Environment & Stack Baseline

- **Framework:** Next.js `16.4.3` (Turbopack enabled)
- **Runtime & React:** Node.js (Route handlers `export const runtime = "nodejs"`), React `19.3.0`, React DOM `19.3.0`
- **Routing Paradigm:** **App Router** (`app/` directory: `layout.tsx`, `page.tsx`, `globals.css`)
- **Package Manager:** `npm` (Lockfile: `package-lock.json`, npm lockfileVersion 3)
- **Styling:** Tailwind CSS `v4.x` with `@tailwindcss/turbopack` and Turbopack CSS loaders
- **TypeScript:** `5.x`, strict mode enabled, path alias `@/*` -> `./*`
- **Linting:** ESLint 9 with `eslint-config-next`

---

## 2. Dependencies & Additions

### Missing Core Dependencies Required for Sutrasandhi
- `better-sqlite3` (+ `@types/better-sqlite3`): High-performance SQLite engine with WAL mode and native `.backup()` support for pre-run snapshots and 1-click rollback.
- `zod`: Strict JSON schema validation for all LLM inputs/outputs, pipeline payloads, and route handler contracts.
- `graphology` & traversal helpers: In-memory directed acyclic graph (DAG) representation, topological sort, ancestor/descendant traversal, cycle checks.
- `cytoscape` & `cytoscape-dagre` (+ types): Interactive directed graph visualization for regulatory lineage, policy version graphs, and the 8-step Admin Pipeline DAG. Must be dynamically loaded on client-side (`next/dynamic(..., { ssr: false })`).
- `diff` (+ `@types/diff`): Word-level and split/unified diff computation (jsdiff) for `v1 vs v2` regulatory alignment, internal policy redlines, and gap analysis.
- `pdfjs-dist`: Deterministic parsing of official RBI PDF circulars and directions (`pdfjs-dist/legacy/build/pdf.mjs`).
- `tsx`: TypeScript script executor for CLI commands (`scripts/ingest`, `scripts/extract`, `scripts/eval`, `scripts/smoke`).
- `vitest`: Fast unit and integration test runner.
- `@playwright/test`: End-to-end browser testing framework.

---

## 3. Bundling & Sandbox Guardrails

1. **`serverExternalPackages`:** `better-sqlite3` (C++ native addon) and `pdfjs-dist` (requires native Node worker handling) must be listed in `serverExternalPackages` in `next.config.ts` so Next.js and Turbopack never bundle them into client or server bundles.
2. **Offline Font Strategy:** Next.js default Google Fonts fetching fails in network-isolated sandbox environments. Sutrasandhi configures custom font stacks for:
   - UI: Inter (`var(--font-sans)`, with robust system sans-serif fallback)
   - Regulatory Text: Source Serif 4 (`var(--font-serif)`, with Georgia / serif fallback)
   - References, Hashes, IDs: JetBrains Mono (`var(--font-mono)`, with Menlo / monospace fallback)
3. **Database Architecture:** Single SQLite file (`data/sutrasandhi.db`), WAL mode (`PRAGMA journal_mode = WAL; PRAGMA busy_timeout = 5000; PRAGMA foreign_keys = ON;`), snapshot storage under `data/snapshots/`.
4. **LLM Execution Guardrail:** Single adapter with deterministic SHA-256 caching (`llm_cache` in SQLite), support for `LLM_MODE=live|replay|off`. Bounded batches (max 40 candidates) to prevent rate limits and token spikes.

---

## 4. Folder Structure Conventions

```
sutrasandhi/
├── app/                  # App Router pages and API routes
│   ├── api/              # Route handlers (NodeJS runtime)
│   ├── library/          # RBI Corpus Explorer (P1 -> cp1 -> cp2)
│   ├── lineage/          # Multi-hop lineage DAG & As-Of Date slider
│   ├── compare/          # SplitDiff v1 vs v2 & Patch Consolidation
│   ├── ledger/           # Normative Obligation Ledger
│   ├── organization/     # Synthetic Bank Product & Policy Version Graph
│   ├── impact/           # Tri-layer impact ripple (Policy, Process, System)
│   ├── assessments/[id]/ # Regulatory Change Assessment & Exposure Calculator
│   ├── admin/pipeline/   # 8-step live pipeline DAG, Alert cards & Rollback
│   ├── audit/            # SHA-256 tamper-evident audit log & trace
│   ├── evaluation/       # Pipeline metrics, golden sets, adversarial tests
│   └── about/            # Project architecture and methodology
├── src/
│   ├── server/           # Backend modules (db, graph, asof, audit, verify, llm, pipeline, impact, assessment, rbac, alerts, mcp)
│   ├── contracts/        # Zod validation schemas
│   └── components/       # Shared UI components (badges, graphs, diff, alerts, dialogs)
├── prompts/              # Versioned markdown prompt templates
├── config/               # Severity formulas, module topologies, loan book exposure
├── data/                 # Raw PDFs, corpus manifest, synthetic bank seeds, snapshots
├── scripts/              # Ingest, extract, eval, snapshot, smoke CLI scripts
└── docs/                 # Documentation, audit, decisions, demo walk-through
```

---

## 5. Verification Plan

Each step concludes with:
- TypeScript type-check (`npm run typecheck`)
- ESLint verification (`npm run lint`)
- Test suites (`npm run test`)
- Production build validation (`npm run build`)
- Visual UI inspection

