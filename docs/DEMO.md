# Sutrasandhi - End-to-End Demonstration Script & Walkthrough

**Target Audience:** Hackathon Judges, Compliance Officers, Chief Risk Officers, Enterprise Software Architects  
**Institution Perspective:** Demo Bank (synthetic Scheduled Commercial Bank, ₹2,50,000 Cr Loan Book, 16.50% Capital Adequacy Ratio)  
**Product Framing:** Regulatory Change & Impact Center for Core Banking & Lending Modules  
**Reset Time:** `< 20ms` via `npm run demo:reset`  

---

## 1. Executive Summary & Core Value Proposition

> *"Every RBI circular points to another circular. Sutrasandhi resolves the chain, so you act on the rule that is actually in force, and see what it changes for your institution, with every claim traceable to a source paragraph."*

### Why Sutrasandhi Wins:
1. **Multi-Hop Circular Lineage & As-Of Date Engine:** Circulars rarely exist in isolation; the 2026 ECL Directions explicitly repeal the 2025 IRAC Directions with a statutory savings clause preserving prior actions until 1 April 2027. Sutrasandhi evaluates instrument status dynamically on any slider date.
2. **Hierarchical Version Tree (`P1 -> cp1 (v1, v2, v3) -> cp2`):** Tracks regulatory pillars down to chapters and sections, supporting linear versioning, skip-version dependencies, and multi-parent policy branches.
3. **Dual-Mode Experience (User vs. Admin):**
   - **User Workspace:** Product views, interactive policy graph (`v1 -> v2 -> v3`), and one-click GitHub-style side-by-side split diffs.
   - **Admin Control Plane (`/admin/pipeline`):** Live 4-stage parallel DAG color-coded by status, structured 3-part alert cards, Two-Tier Resolution (Agent Auto-Fix vs. HITL Approval), and 1-click SQLite snapshot rollback.
4. **Prudential Realism with Level 3 Financial Exposure:** Grounded in authentic RBI clauses, calculating ₹2,50,000 Cr portfolio provisioning deltas (+₹899.5 Cr incremental charge, -36 bps day-1 CAR, -7 bps Year-1 with RBI 5-year transitional relief).
5. **Zero Fabricated Metrics & Ironclad Guardrails:** Negative-control isolation guarantees deposit accounts (Savings Accounts) remain 100% unaffected by credit rules with 0.0% false positives.

---

## 2. 10-Minute Walkthrough Script

### Scene 1: Executive Dashboard & Regulatory Radar
- **URL:** [`/`](sutrasandhi/app/page.tsx)
- **Talking Point:** Compliance officers open Sutrasandhi to immediately see the institutional regulatory horizon.
- **What to Demonstrate:**
  1. **Permanent Synthetic Banner:** Unambiguously denotes synthetic demo environment ("Demo Bank").
  2. **Top Bar As-Of Control:** Global date selector dynamically changing institutional perspective (try toggling between Today, 1 July 2026, and 1 April 2027).
  3. **High-Urgency Radar:** 2026 ECL Directions countdown to 1 April 2027 with direct delta callout: `+₹899.5 Cr` incremental provisions and `-36 bps` day-1 CAR impact.
  4. Click **"Inspect Financial Exposure &rarr;"** to preview Level 3 assessment.

### Scene 2: Authentic RBI Corpus Library & Deep Deep-Linking
- **URL:** [`/library`](sutrasandhi/app/library/page.tsx) and [`/library/doc-ecl-2026`](sutrasandhi/app/library/[id]/page.tsx)
- **Talking Point:** Sutrasandhi never hallucinates regulatory text. Everything is parsed into chapters (`cp1`), sections (`cp2`), and verbatim paragraphs.
- **What to Demonstrate:**
  1. Inspect the 7 authentic RBI instruments with official notification numbers, publication dates, and SHA-256 checksums.
  2. Click into **"Master Direction – Expected Credit Loss (ECL) Framework for Commercial Banks, 2026"**.
  3. Notice chapter hierarchy navigation (`Chapter I` through `Chapter IV`), section summaries with TF-IDF keyword tags, and deep-linkable paragraph anchors (`#para-ecl-4-1`).
  4. Show the verbatim quote verification badge (`100% verified`).

### Scene 3: Multi-Hop Circular Lineage & As-Of Date Engine
- **URL:** [`/lineage`](sutrasandhi/app/lineage/page.tsx)
- **Talking Point:** Lineage resolution discovers how directions repeal, replace, or amend older circulars.
- **What to Demonstrate:**
  1. View the interactive lineage graph connecting `doc-ecl-2026` to `doc-irac-2025` with an explicit `repeals` edge.
  2. Click on the edge to inspect the **Verified Evidence Span**:
     > *"These Directions shall repeal the Reserve Bank of India (Commercial Banks – Income Recognition, Asset Classification and Provisioning) Directions, 2025 with effect from April 1, 2027..."*
  3. Highlight the statutory **Savings Clause**:
     > *"provided that actions taken or initiated under the repealed directions prior to April 1, 2027 shall be deemed to have been taken under the corresponding provisions of these Directions."*
  4. Adjust the As-Of slider: on `2026-05-01`, `doc-ecl-2026` is labeled `not_yet_effective` and `doc-irac-2025` is `in_force`; on `2027-04-01`, statuses dynamically flip!

### Scene 4: Version Comparison (`v1 vs v2` Diff) & Patch Consolidation
- **URL:** [`/compare`](sutrasandhi/app/compare/page.tsx)
- **Talking Point:** Compliance officers waste hundreds of hours manually comparing regulatory circulars. Sutrasandhi automates word-level diffing and statutory patch substitutions.
- **What to Demonstrate:**
  1. **Replacement Compare:** Select preset `"IRAC 2025 -> ECL 2026"`.
  2. Show word-level `<SplitDiff>` highlighting green additions (`12-month expected credit losses`, `Stage 1`) and red deletions (`provisions towards standard assets`).
  3. Filter by Change Class: `threshold`, `definition`, `scope`.
  4. Switch to **Patch Consolidation Mode**: inspect the credit risk amendment inserting new provisioning floors. Point out the amber disclaimer badge:
     > `Derived consolidation, not an official RBI text`

### Scene 5: Normative Obligation Ledger
- **URL:** [`/ledger`](sutrasandhi/app/ledger/page.tsx)
- **Talking Point:** Extracts actionable legal mandates (`shall`, `must`, `required`) with exact parameters.
- **What to Demonstrate:**
  1. Show KPI counters: 28 total obligations, 100% verified quotes.
  2. Filter by modality (`shall`, `must`) and status (`in_force` vs `not_yet_effective`).
  3. Click any obligation to open the slide-over inspection drawer: shows subject role (`Commercial Banks`), applies to (`Performing & Non-Performing Portfolios`), and verbatim source paragraph.

### Scene 6: User Product View & Policy Version Graph
- **URL:** [`/organization`](sutrasandhi/app/organization/page.tsx)
- **Talking Point:** The compliance officer's workspace shows the bank's active product lines and mapped internal policies.
- **What to Demonstrate:**
  1. Inspect Demo Bank's 5 products: Home Loans, MSME, Personal Loans, Treasury, and Savings Accounts.
  2. Highlight the **Negative Control Guardrail**: Savings Accounts is marked with a special badge and verified unaffected.
  3. Click on **"Credit Risk & Asset Classification Policy"**: shows interactive version nodes (`v1.0`, `v2.0`, `v3.0`).
  4. Click `v2.0` vs `v3.0`: opens a live GitHub-style split diff of internal bank policy redlines.

### Scene 7: Parallel Tri-Layer Ripple & Level 3 Financial Impact
- **URL:** [`/impact`](sutrasandhi/app/impact/page.tsx) and [`/assessments/evt-ecl-2026`](sutrasandhi/app/assessments/evt-ecl-2026)
- **Talking Point:** Changes ripple across three layers: Policy, Process, and System.
- **What to Demonstrate:**
  1. View the Tri-Layer ripple viewer: filter between Policy changes, Process SOPs, and IT System Modules (`MOD-ECL-ENGINE`).
  2. Demonstrate the **Confirm / Review workflow** with instant status updates.
  3. Navigate to the **Level 3 Financial Impact Assessment**:
     - Total Loan Exposure: ₹2,50,000 Cr.
     - Incremental Provision Delta: `+₹899.5 Cr` across 5 portfolio buckets.
     - Day-1 Unadjusted CAR: `16.14%` (-36 bps impact).
     - Year-1 with RBI 5-Year Transitional Relief: `16.43%` (-7 bps net impact).
  4. Show every provision rate linked to verified RBI paragraph citations.

### Scene 8: Admin Pipeline Control Plane & 1-Click Rollback
- **URL:** [`/admin/pipeline`](sutrasandhi/app/admin/pipeline/page.tsx)
- **Talking Point:** Enterprise governance control plane for orchestrating the 8-step agentic workflow.
- **What to Demonstrate:**
  1. **Color-Coded Agentic DAG:** Visualizes the 4 stages / 8 steps color-coded by execution state.
  2. **Structured Alert Cards:** View 3-part cards: (a) What happened, (b) Remediation plan, (c) Interactive checklist.
  3. **Two-Tier Resolution:** Show "Agent Auto-Fix" for low-priority alerts vs. "HITL Approve" button capturing approver name and role.
  4. **Stable SQLite Snapshot & 1-Click Rollback:** Demonstrate taking a live snapshot, and restoring from a stable state in `< 20ms`.

### Scene 9: Cryptographic Hash-Chained Audit Ledger
- **URL:** [`/audit`](sutrasandhi/app/audit/page.tsx)
- **Talking Point:** Ironclad compliance requires tamper-evident audit trails.
- **What to Demonstrate:**
  1. View the immutable audit ledger with block numbers, actor names, actions, timestamps, and SHA-256 hashes.
  2. Click **"Verify Chain Integrity"**: executes runtime block-by-block hash verification across 120+ blocks.
  3. Point out that SQLite database triggers physically abort any attempt to `UPDATE` or `DELETE` audit rows.

### Scene 10: Empirical Evaluation & Guardrail Proof
- **URL:** [`/evaluation`](sutrasandhi/app/evaluation/page.tsx)
- **Talking Point:** Strictly non-fabricated, stored metrics proving pipeline fidelity.
- **What to Demonstrate:**
  1. Lineage Precision & Recall: `100.0% / 100.0%`.
  2. Citation Span Verification: `100.0%` (28/28 verified).
  3. Negative Control FP Rate: `0.0%`.
  4. Snapshot & Rollback Latency: `1.0ms` snap / `17.0ms` restore.
  5. Inspect the Adversarial Test Results table proving prompt injection defense and crash recovery.
  6. Click **"Run Live Benchmark"** to trigger a real-time re-evaluation in `< 100ms`.

---

## 3. Quickstart & Verification Commands

```bash
# 1. Prepare clean pristine demo state
npm run demo:prepare

# 2. Reset database state in < 20ms during presentations
npm run demo:reset

# 3. Run all 41 unit and adversarial test suites
npm run test

# 4. Run typecheck and linting
npm run typecheck
npm run lint

# 5. Build production bundle
npm run build

# 6. Start production server
npm run start
```
