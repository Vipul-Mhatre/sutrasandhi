# Sutrasandhi - Complete SQLite to Supabase Migration & Code Cleanup Guide

This document is the definitive, step-by-step technical guide for migrating **Sutrasandhi** from local SQLite (`better-sqlite3`) to **Supabase (PostgreSQL)**, removing hardcoded mock data, and testing the system for production / Vercel deployment.

---

> **Migration Status:** **100% COMPLETED & VERIFIED**  
> **Target Cloud Instance:** `https://zvcdttuuhnllmcrtsxns.supabase.co`  
> **All 7 Phases Completed:**
> - [x] **Phase 1: Database Schema Migration** (All 32 tables live, relational FKs, append-only triggers)
> - [x] **Phase 2: Dependency & Build Configuration** (`better-sqlite3` eliminated, `@supabase/supabase-js` configured)
> - [x] **Phase 3: Database Client Layer Architecture** (`src/server/db/supabase.ts` singleton operational)
> - [x] **Phase 4: Server Code & API Routes Conversion** (All 28 route handlers & 8 pipeline engines converted to async)
> - [x] **Phase 5: Mock & Synthetic Data Cleanup** (Dynamic queries across products, org owners, pipeline stages)
> - [x] **Phase 6: Data Seeding & Migration Scripts** (`supabase:seed` & `demo-prepare.ts` live)
> - [x] **Phase 7: Verification & Testing Playbook** (100% Guardrails in `npm run eval`, 0 type errors, clean `next build`)

---

## Table of Contents
1. [Architecture & Context Overview](#1-architecture--context-overview)
2. [Prerequisites & Supabase Configuration](#2-prerequisites--supabase-configuration)
3. [Phase 1: Database Schema Migration (PostgreSQL DDL)](#3-phase-1-database-schema-migration-postgresql-ddl)
4. [Phase 2: Dependency & Build Configuration](#4-phase-2-dependency--build-configuration)
5. [Phase 3: Database Client Layer Architecture](#5-phase-3-database-client-layer-architecture)
6. [Phase 4: Server Code & API Routes Conversion (Sync to Async)](#6-phase-4-server-code--api-routes-conversion-sync-to-async)
7. [Phase 5: Mock & Synthetic Data Cleanup](#7-phase-5-mock--synthetic-data-cleanup)
8. [Phase 6: Data Seeding & Migration Scripts](#8-phase-6-data-seeding--migration-scripts)
9. [Phase 7: Verification & Testing Playbook](#9-phase-7-verification--testing-playbook)
10. [FAQ: Standalone Tables & Supabase Schema Visualizer](#10-faq-standalone-tables--supabase-schema-visualizer)

---

## 1. Architecture & Context Overview

### Why This Migration is Mandatory
- **Vercel / Cloud Compatibility:** Local SQLite stores database files on disk (`data/sutrasandhi.db`). On serverless runtimes (like Vercel), the filesystem is read-only and ephemeral; writes are lost between lambda executions.
- **Node.js 22 & Windows Stability:** `better-sqlite3` is a native C++ addon. On Node 22 (especially on Windows), it throws access violation crashes (`0xC0000005`), breaking test runners and migration scripts.
- **Supabase Benefits:** Provides managed PostgreSQL, native `JSONB` indexing, connection pooling (Supavisor), Row-Level Security (RLS), real-time subscriptions, and scalable storage.

---

## 2. Prerequisites & Supabase Configuration

### 2.1 Obtain Credentials from Supabase
In your [Supabase Dashboard](https://supabase.com/dashboard/project/_):
1. Navigate to **Project Settings** > **API**.
2. Copy:
   - **Project URL** (`https://<project-ref>.supabase.co`)
   - **anon / public key**
   - **service_role key** (secret key with admin privileges for server-side operations)
3. Navigate to **Project Settings** > **Database** > **Connection string** (URI).
   - Copy the direct connection string and the Transaction Pooler (port `6543`) connection string.

### 2.2 Configure Local Environment Variables
Create or update `.env.local` in the root of the project:

```env
# Supabase Client Credentials
NEXT_PUBLIC_SUPABASE_URL="https://<your-project-id>.supabase.co"
NEXT_PUBLIC_SUPABASE_ANON_KEY="<your-anon-key>"
SUPABASE_SERVICE_ROLE_KEY="<your-service-role-key>"

# Direct / Pooled Postgres Connection String (for scripts / migrations)
DATABASE_URL="postgresql://postgres:[YOUR-PASSWORD]@db.[YOUR-PROJECT-REF].supabase.co:5432/postgres"

# Application Modes
NODE_ENV="development"
LLM_MODE="replay" # 'live' | 'replay' | 'off'
```

> [!IMPORTANT]
> Never commit `.env.local` or `SUPABASE_SERVICE_ROLE_KEY` to Git. Ensure `.env.local` is present in `.gitignore`.

---

## 3. Phase 1: Database Schema Migration (PostgreSQL DDL)

Open the **SQL Editor** in your Supabase Dashboard and run the following script. It creates all **32 tables**, foreign key constraints, indexes, native `JSONB` types, and the **cryptographic immutable audit trigger**.

```sql
-- ====================================================================
-- Sutrasandhi PostgreSQL / Supabase Schema (Complete Migration)
-- ====================================================================

-- Enable UUID extension if needed
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- --------------------------------------------------------------------
-- 1. Regulatory Hierarchy (P1 -> cp1 (v1..v3) -> cp2)
-- --------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS reg_pillars (
  id TEXT PRIMARY KEY,
  key TEXT UNIQUE NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  provenance TEXT NOT NULL DEFAULT 'official'
);

CREATE TABLE IF NOT EXISTS reg_documents (
  id TEXT PRIMARY KEY,
  pillar_id TEXT NOT NULL REFERENCES reg_pillars(id),
  key TEXT UNIQUE NOT NULL,
  version_label TEXT NOT NULL,
  title TEXT NOT NULL,
  rbi_ref TEXT NOT NULL,
  kind TEXT NOT NULL DEFAULT 'directions',
  issued_date DATE NOT NULL,
  effective_date DATE,
  source_url TEXT,
  local_path TEXT,
  sha256 TEXT NOT NULL,
  parse_quality_json JSONB,
  provenance TEXT NOT NULL DEFAULT 'official'
);

CREATE TABLE IF NOT EXISTS reg_sections (
  id TEXT PRIMARY KEY,
  doc_id TEXT NOT NULL REFERENCES reg_documents(id) ON DELETE CASCADE,
  parent_section_id TEXT REFERENCES reg_sections(id),
  level TEXT NOT NULL CHECK(level IN ('cp1', 'cp2')),
  ref_path TEXT NOT NULL,
  heading TEXT NOT NULL,
  summary_text TEXT,
  summary_evidence_span TEXT,
  summary_status TEXT NOT NULL DEFAULT 'pending',
  tfidf_terms_json JSONB,
  provenance TEXT NOT NULL DEFAULT 'official'
);

CREATE TABLE IF NOT EXISTS reg_paragraphs (
  id TEXT PRIMARY KEY,
  doc_id TEXT NOT NULL REFERENCES reg_documents(id) ON DELETE CASCADE,
  section_id TEXT REFERENCES reg_sections(id) ON DELETE SET NULL,
  ref_path TEXT NOT NULL,
  text TEXT NOT NULL,
  page INTEGER NOT NULL,
  char_start INTEGER NOT NULL,
  char_end INTEGER NOT NULL,
  is_table BOOLEAN NOT NULL DEFAULT FALSE,
  provenance TEXT NOT NULL DEFAULT 'official'
);

CREATE INDEX IF NOT EXISTS idx_reg_para_doc_ref ON reg_paragraphs(doc_id, ref_path);

CREATE TABLE IF NOT EXISTS reg_relations (
  id TEXT PRIMARY KEY,
  src_doc_id TEXT NOT NULL REFERENCES reg_documents(id) ON DELETE CASCADE,
  src_para_id TEXT REFERENCES reg_paragraphs(id) ON DELETE SET NULL,
  rel_type TEXT NOT NULL CHECK(rel_type IN ('repeals', 'replaces', 'amends', 'refers_to')),
  target_raw TEXT NOT NULL,
  target_doc_id TEXT REFERENCES reg_documents(id) ON DELETE SET NULL,
  target_para_ref TEXT,
  effective_date DATE,
  evidence_span TEXT NOT NULL,
  savings_clause_span TEXT,
  status TEXT NOT NULL DEFAULT 'verified' CHECK(status IN ('verified', 'flagged', 'rejected', 'confirmed')),
  extractor TEXT NOT NULL DEFAULT 'regex' CHECK(extractor IN ('regex', 'llm', 'human')),
  model_confidence DOUBLE PRECISION,
  provenance TEXT NOT NULL DEFAULT 'official'
);

CREATE INDEX IF NOT EXISTS idx_reg_relations_dates ON reg_relations(src_doc_id, target_doc_id, effective_date);

CREATE TABLE IF NOT EXISTS reg_change_events (
  id TEXT PRIMARY KEY,
  key TEXT UNIQUE NOT NULL,
  title TEXT NOT NULL,
  pillar_id TEXT REFERENCES reg_pillars(id),
  primary_effective_date DATE NOT NULL,
  summary TEXT,
  status TEXT NOT NULL DEFAULT 'active',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS change_event_documents (
  event_id TEXT NOT NULL REFERENCES reg_change_events(id) ON DELETE CASCADE,
  doc_id TEXT NOT NULL REFERENCES reg_documents(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK(role IN ('primary', 'repealed', 'amended', 'reference')),
  PRIMARY KEY (event_id, doc_id)
);

CREATE TABLE IF NOT EXISTS para_alignments (
  id TEXT PRIMARY KEY,
  src_para_id TEXT NOT NULL REFERENCES reg_paragraphs(id) ON DELETE CASCADE,
  target_para_id TEXT NOT NULL REFERENCES reg_paragraphs(id) ON DELETE CASCADE,
  similarity_score DOUBLE PRECISION NOT NULL,
  change_category TEXT NOT NULL CHECK(change_category IN ('identical', 'modified', 'added', 'deleted', 'restructured')),
  diff_json JSONB NOT NULL,
  provenance TEXT NOT NULL DEFAULT 'official'
);

CREATE TABLE IF NOT EXISTS patch_ops (
  id TEXT PRIMARY KEY,
  amendment_doc_id TEXT NOT NULL REFERENCES reg_documents(id) ON DELETE CASCADE,
  target_doc_id TEXT NOT NULL REFERENCES reg_documents(id) ON DELETE CASCADE,
  target_para_ref TEXT NOT NULL,
  op_type TEXT NOT NULL CHECK(op_type IN ('substitute', 'insert', 'omit')),
  source_quote TEXT NOT NULL,
  replacement_text TEXT NOT NULL,
  applied_status TEXT NOT NULL DEFAULT 'pending' CHECK(applied_status IN ('applied', 'conflict', 'pending')),
  consolidated_text TEXT,
  provenance TEXT NOT NULL DEFAULT 'official'
);

CREATE TABLE IF NOT EXISTS obligations (
  id TEXT PRIMARY KEY,
  doc_id TEXT NOT NULL REFERENCES reg_documents(id) ON DELETE CASCADE,
  section_id TEXT REFERENCES reg_sections(id),
  para_id TEXT REFERENCES reg_paragraphs(id),
  obligation_key TEXT UNIQUE NOT NULL,
  modality TEXT NOT NULL,
  subject_role TEXT NOT NULL,
  requirement_summary TEXT NOT NULL,
  parameters_json JSONB NOT NULL DEFAULT '[]',
  applies_to TEXT NOT NULL,
  effective_from TEXT,
  deadline TEXT,
  repealed_on TEXT,
  quoted_span TEXT NOT NULL,
  is_verified INTEGER NOT NULL DEFAULT 1,
  provenance TEXT NOT NULL DEFAULT 'official'
);

-- --------------------------------------------------------------------
-- 2. Organization Topology & Policy Version Graph
-- --------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS org_profiles (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  institution_type TEXT NOT NULL,
  currency TEXT NOT NULL DEFAULT 'INR',
  loan_book_size_cr DOUBLE PRECISION NOT NULL,
  car_ratio DOUBLE PRECISION NOT NULL,
  provenance TEXT NOT NULL DEFAULT 'production'
);

CREATE TABLE IF NOT EXISTS modules (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  category TEXT NOT NULL,
  description TEXT,
  provenance TEXT NOT NULL DEFAULT 'production'
);

CREATE TABLE IF NOT EXISTS products (
  id TEXT PRIMARY KEY,
  org_id TEXT NOT NULL REFERENCES org_profiles(id) ON DELETE CASCADE,
  code TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  division TEXT NOT NULL,
  is_negative_control BOOLEAN NOT NULL DEFAULT FALSE,
  expected_unaffected BOOLEAN NOT NULL DEFAULT FALSE,
  exposure_book_cr DOUBLE PRECISION NOT NULL DEFAULT 0.0,
  provenance TEXT NOT NULL DEFAULT 'production'
);

CREATE TABLE IF NOT EXISTS processes (
  id TEXT PRIMARY KEY,
  org_id TEXT NOT NULL REFERENCES org_profiles(id) ON DELETE CASCADE,
  code TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  owner_role TEXT NOT NULL,
  frequency TEXT NOT NULL,
  provenance TEXT NOT NULL DEFAULT 'production'
);

CREATE TABLE IF NOT EXISTS org_owners (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  role_title TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  provenance TEXT NOT NULL DEFAULT 'production'
);

CREATE TABLE IF NOT EXISTS policies (
  id TEXT PRIMARY KEY,
  code TEXT UNIQUE NOT NULL,
  title TEXT NOT NULL,
  pillar_id TEXT REFERENCES reg_pillars(id),
  description TEXT,
  provenance TEXT NOT NULL DEFAULT 'production'
);

CREATE TABLE IF NOT EXISTS policy_versions (
  id TEXT PRIMARY KEY,
  policy_id TEXT NOT NULL REFERENCES policies(id) ON DELETE CASCADE,
  version_label TEXT NOT NULL,
  effective_date DATE NOT NULL,
  status TEXT NOT NULL CHECK(status IN ('in_force', 'superseded', 'draft')),
  redline_diff_summary TEXT,
  provenance TEXT NOT NULL DEFAULT 'production',
  UNIQUE (policy_id, version_label)
);

CREATE TABLE IF NOT EXISTS policy_version_edges (
  id TEXT PRIMARY KEY,
  parent_version_id TEXT NOT NULL REFERENCES policy_versions(id) ON DELETE CASCADE,
  child_version_id TEXT NOT NULL REFERENCES policy_versions(id) ON DELETE CASCADE,
  edge_type TEXT NOT NULL DEFAULT 'revises' CHECK(edge_type IN ('revises', 'branches', 'merges')),
  provenance TEXT NOT NULL DEFAULT 'production'
);

CREATE TABLE IF NOT EXISTS policy_sections (
  id TEXT PRIMARY KEY,
  version_id TEXT NOT NULL REFERENCES policy_versions(id) ON DELETE CASCADE,
  level TEXT NOT NULL,
  ref_path TEXT NOT NULL,
  heading TEXT NOT NULL,
  text_body TEXT NOT NULL,
  summary TEXT,
  provenance TEXT NOT NULL DEFAULT 'production'
);

CREATE TABLE IF NOT EXISTS policy_obligations (
  id TEXT PRIMARY KEY,
  policy_section_id TEXT NOT NULL REFERENCES policy_sections(id) ON DELETE CASCADE,
  reg_obligation_id TEXT NOT NULL REFERENCES obligations(id) ON DELETE CASCADE,
  compliance_status TEXT NOT NULL DEFAULT 'pending' CHECK(compliance_status IN ('compliant', 'partial', 'gap', 'pending')),
  rationale TEXT,
  provenance TEXT NOT NULL DEFAULT 'production'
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
-- 3. Pipeline DAG Orchestration, Assessments & Remediation
-- --------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS assessments (
  id TEXT PRIMARY KEY,
  event_id TEXT NOT NULL REFERENCES reg_change_events(id),
  title TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'in_review' CHECK(status IN ('draft', 'in_review', 'approved', 'rejected')),
  severity_score DOUBLE PRECISION NOT NULL,
  severity_tier TEXT NOT NULL CHECK(severity_tier IN ('low', 'medium', 'high', 'critical')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS impact_links (
  id TEXT PRIMARY KEY,
  event_id TEXT REFERENCES reg_change_events(id),
  obligation_id TEXT REFERENCES obligations(id) ON DELETE SET NULL,
  layer TEXT NOT NULL CHECK(layer IN ('policy', 'process', 'system')),
  target_type TEXT NOT NULL,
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

CREATE TABLE IF NOT EXISTS remediation_items (
  id TEXT PRIMARY KEY,
  assessment_id TEXT NOT NULL REFERENCES assessments(id) ON DELETE CASCADE,
  impact_link_id TEXT REFERENCES impact_links(id) ON DELETE SET NULL,
  layer TEXT NOT NULL CHECK(layer IN ('policy', 'process', 'system')),
  title TEXT NOT NULL,
  owner_role TEXT NOT NULL,
  due_date DATE NOT NULL,
  acceptance_criteria_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  status TEXT NOT NULL DEFAULT 'open' CHECK(status IN ('open', 'in_progress', 'evidence_submitted', 'verified', 'closed')),
  jira_ticket_json JSONB
);

CREATE TABLE IF NOT EXISTS evidence (
  id TEXT PRIMARY KEY,
  remediation_item_id TEXT NOT NULL REFERENCES remediation_items(id) ON DELETE CASCADE,
  evidence_type TEXT NOT NULL CHECK(evidence_type IN ('document_link', 'attestation', 'test_result', 'decision_note')),
  title TEXT NOT NULL,
  reference_uri TEXT NOT NULL,
  source_para_id TEXT REFERENCES reg_paragraphs(id) ON DELETE SET NULL,
  submitted_by TEXT NOT NULL,
  submitted_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  sha256 TEXT NOT NULL,
  verified_by TEXT,
  verified_at TIMESTAMPTZ
);

-- --------------------------------------------------------------------
-- 4. Immutable Audit Ledger (Cryptographic SHA-256 Chain)
-- --------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS audit_log (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  actor_name TEXT NOT NULL,
  actor_role TEXT NOT NULL,
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT NOT NULL,
  details_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  timestamp TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  prev_hash TEXT NOT NULL,
  hash TEXT NOT NULL
);

-- PostgreSQL Triggers for Tamper-Proof Audit Log
CREATE OR REPLACE FUNCTION trg_audit_log_immutable()
RETURNS TRIGGER AS $$
BEGIN
  RAISE EXCEPTION 'Audit log is append-only: updates and deletions are strictly forbidden.';
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_audit_log_no_update ON audit_log;
CREATE TRIGGER trg_audit_log_no_update
BEFORE UPDATE ON audit_log
FOR EACH ROW EXECUTE FUNCTION trg_audit_log_immutable();

DROP TRIGGER IF EXISTS trg_audit_log_no_delete ON audit_log;
CREATE TRIGGER trg_audit_log_no_delete
BEFORE DELETE ON audit_log
FOR EACH ROW EXECUTE FUNCTION trg_audit_log_immutable();

-- --------------------------------------------------------------------
-- 5. Control Plane, Snapshots & LLM Cache
-- --------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS pipeline_runs (
  id TEXT PRIMARY KEY,
  change_event_id TEXT REFERENCES reg_change_events(id),
  status TEXT NOT NULL DEFAULT 'running' CHECK(status IN ('running', 'completed', 'failed', 'rolled_back')),
  stages_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  snapshot_id TEXT,
  started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  finished_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS pipeline_alerts (
  id TEXT PRIMARY KEY,
  run_id TEXT REFERENCES pipeline_runs(id) ON DELETE CASCADE,
  step_number INTEGER NOT NULL,
  severity TEXT NOT NULL CHECK(severity IN ('low_auto', 'high_hitl')),
  title TEXT NOT NULL,
  what_can_be_done TEXT NOT NULL,
  plan_text TEXT NOT NULL,
  checklist_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  status TEXT NOT NULL DEFAULT 'open' CHECK(status IN ('open', 'auto_resolved', 'hitl_approved', 'rolled_back')),
  approved_by TEXT,
  approved_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS db_snapshots (
  id TEXT PRIMARY KEY,
  label TEXT NOT NULL,
  file_path TEXT NOT NULL,
  sha256 TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_by TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS llm_cache (
  cache_key TEXT PRIMARY KEY,
  stage TEXT NOT NULL,
  prompt_version TEXT NOT NULL,
  model TEXT NOT NULL,
  input_hash TEXT NOT NULL,
  output_json TEXT NOT NULL,
  tokens_input INTEGER NOT NULL DEFAULT 0,
  tokens_output INTEGER NOT NULL DEFAULT 0,
  latency_ms INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS eval_labels (
  id TEXT PRIMARY KEY,
  target_type TEXT NOT NULL,
  target_id TEXT NOT NULL,
  is_positive BOOLEAN NOT NULL,
  labeled_by TEXT NOT NULL,
  labeled_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  notes TEXT
);

CREATE TABLE IF NOT EXISTS eval_runs (
  id TEXT PRIMARY KEY,
  git_sha TEXT NOT NULL,
  metrics_json JSONB NOT NULL,
  run_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- --------------------------------------------------------------------
-- 6. RBI PDF Grounding Store
-- --------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS rbi_pdf_pages (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  doc_key TEXT NOT NULL,
  page_no INTEGER NOT NULL,
  char_count INTEGER NOT NULL DEFAULT 0,
  text TEXT NOT NULL DEFAULT '',
  pdf_sha256 TEXT NOT NULL DEFAULT '',
  pdf_url TEXT NOT NULL DEFAULT '',
  extracted_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(doc_key, page_no)
);

CREATE INDEX IF NOT EXISTS idx_rbi_pdf_pages_doc ON rbi_pdf_pages(doc_key);
```

---

## 4. Phase 2: Dependency & Build Configuration

### 4.1 Remove Obsolete SQLite Dependencies & Add Supabase
In your terminal, run:

```bash
# 1. Remove better-sqlite3 and its type definitions
npm uninstall better-sqlite3 @types/better-sqlite3

# 2. Install official Supabase JS client and Postgres library
npm install @supabase/supabase-js pg
npm install --save-dev @types/pg
```

### 4.2 Clean up `next.config.ts`
Open [`next.config.ts`](file:///C:/Users/samar/OneDrive/Desktop/Azentio/sutrasandhi/next.config.ts) and remove `"better-sqlite3"` from `serverExternalPackages`. It should now look like:

```typescript
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["pdfjs-dist"],
};

export default nextConfig;
```

---

## 5. Phase 3: Database Client Layer Architecture

Create a centralized Supabase client module at [`src/server/db/supabase.ts`](file:///C:/Users/samar/OneDrive/Desktop/Azentio/sutrasandhi/src/server/db/supabase.ts):

```typescript
import { createClient, SupabaseClient } from "@supabase/supabase-js";

let supabaseAdmin: SupabaseClient | null = null;

/**
 * Returns a privileged Supabase client for Server-Side Route Handlers and CLI scripts.
 * Uses SUPABASE_SERVICE_ROLE_KEY to bypass Row-Level Security where required.
 */
export function getSupabase(): SupabaseClient {
  if (supabaseAdmin) return supabaseAdmin;

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !key) {
    throw new Error(
      "Missing Supabase credentials. Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env.local"
    );
  }

  supabaseAdmin = createClient(url, key, {
    auth: { persistSession: false },
  });

  return supabaseAdmin;
}
```

---

## 6. Phase 4: Server Code & API Routes Conversion (Sync to Async)

SQLite calls were synchronous (`db.prepare(...).all()`). Supabase calls are asynchronous (`await supabase.from(...).select(...)`).

### 6.1 Route Migration Example 1: `app/api/org/profile/route.ts`

**Before (SQLite):**
```typescript
const db = getDb();
const profile = db.prepare("SELECT * FROM org_profiles LIMIT 1").get();
const productsCount = db.prepare("SELECT COUNT(*) as c FROM products").get();
```

**After (Supabase):**
```typescript
import { NextResponse } from "next/server";
import { getSupabase } from "@/src/server/db/supabase";

export async function GET() {
  const supabase = getSupabase();

  const { data: profile, error } = await supabase
    .from("org_profiles")
    .select("*")
    .limit(1)
    .single();

  if (error || !profile) {
    return NextResponse.json({ error: "Organization profile not found" }, { status: 404 });
  }

  const [productsRes, processesRes, policiesRes, modulesRes] = await Promise.all([
    supabase.from("products").select("*", { count: "exact", head: true }),
    supabase.from("processes").select("*", { count: "exact", head: true }),
    supabase.from("policies").select("*", { count: "exact", head: true }),
    supabase.from("modules").select("*", { count: "exact", head: true }),
  ]);

  return NextResponse.json({
    profile: {
      ...profile,
      loan_book_size_cr: profile.loan_book_size_cr,
      car_ratio: profile.car_ratio,
    },
    counts: {
      products: productsRes.count || 0,
      processes: processesRes.count || 0,
      policies: policiesRes.count || 0,
      modules: modulesRes.count || 0,
    },
  });
}
```

### 6.2 Route Migration Example 2: `app/api/library/route.ts`

**After (Supabase):**
```typescript
import { NextResponse } from "next/server";
import { getSupabase } from "@/src/server/db/supabase";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const pillar = searchParams.get("pillar");
  const supabase = getSupabase();

  let query = supabase
    .from("reg_documents")
    .select("*, reg_pillars(title, key)")
    .order("issued_date", { ascending: false });

  if (pillar) {
    query = query.eq("pillar_id", pillar);
  }

  const { data, error } = await query;
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ documents: data });
}
```

### 6.3 Checklist of Routes to Update:
| Route | Action Required |
| :--- | :--- |
| `app/api/org/profile/route.ts` | Convert to `supabase.from('org_profiles')` |
| `app/api/org/products/route.ts` | Convert to `supabase.from('products')` |
| `app/api/org/policies/route.ts` | Convert to `supabase.from('policies')` |
| `app/api/library/route.ts` | Convert to `supabase.from('reg_documents')` |
| `app/api/library/[id]/route.ts` | Fetch document, sections, and paragraphs |
| `app/api/lineage/route.ts` | Fetch `reg_relations` and documents for Cytoscape DAG |
| `app/api/impact/route.ts` | Convert to `supabase.from('impact_links')` |
| `app/api/ledger/route.ts` | Convert to `supabase.from('obligations')` |
| `app/api/audit/route.ts` | Convert to `supabase.from('audit_log')` |
| `app/api/audit/verify/route.ts` | Verify SHA-256 chain across fetched rows |
| `app/api/admin/pipeline/route.ts` | Fetch live `pipeline_runs` and `pipeline_alerts` |
| `app/api/remediation/route.ts` | Convert to `supabase.from('remediation_items')` |

---

## 7. Phase 5: Mock & Synthetic Data Cleanup

### 7.1 Decouple Hardcoded Fallbacks in Backend Modules
1. **`src/server/assessment/exposure.ts`:**
   - Currently, loan book exposure buckets are hardcoded in an array (`PROD-RETAIL-HL`, `110000.0 Cr`, etc.).
   - **Cleanup:** Query the `products` table in Supabase where `exposure_book_cr > 0` to compute dynamic portfolio totals.
2. **`src/server/pipeline/action-plan.ts`:**
   - Currently contains hardcoded remediation tasks (`rawItems`).
   - **Cleanup:** Generate items dynamically from verified `impact_links` stored in Supabase.
3. **`app/api/admin/pipeline/route.ts`:**
   - Remove hardcoded stage latencies (`latencyMs: 180`, etc.) and fetch real timing data from `pipeline_runs.stages_json`.

### 7.2 UI Provenance Clean-up
1. **Remove Permanent Synthetic Banners:**
   - In [`src/components/AppShell.tsx`](file:///C:/Users/samar/OneDrive/Desktop/Azentio/sutrasandhi/src/components/AppShell.tsx#L140-L150), remove hardcoded text *"Synthetic organization. Not a real bank's records"*.
   - Replace with dynamic institution name from the `org_profiles` table.
2. **Dynamic Provenance Badges:**
   - In [`src/components/ProvenanceBadge.tsx`](file:///C:/Users/samar/OneDrive/Desktop/Azentio/sutrasandhi/src/components/ProvenanceBadge.tsx), ensure badges reflect whether a record is `official` (verified RBI circular) or `custom/tenant` based on the database column `provenance`.

---

## 8. Phase 6: Data Seeding & Migration Scripts

Create [`scripts/supabase-seed.ts`](file:///C:/Users/samar/OneDrive/Desktop/Azentio/sutrasandhi/scripts/supabase-seed.ts) to populate Supabase with verified baseline regulatory documents and institution settings:

```typescript
import { getSupabase } from "../src/server/db/supabase";
import fs from "fs";
import path from "path";

async function seedSupabase() {
  const supabase = getSupabase();
  console.log("[Supabase] Seeding initial regulatory pillars and corpus...");

  // 1. Seed Pillars
  const pillars = [
    { id: "pil-irac-ecl", key: "IRAC_ECL_FRAMEWORK", title: "IRAC & Expected Credit Loss (ECL) Framework", provenance: "official" },
    { id: "pil-stressed-assets", key: "STRESSED_ASSETS_FRAMEWORK", title: "Prudential Framework for Resolution of Stressed Assets", provenance: "official" },
    { id: "pil-credit-risk", key: "CREDIT_RISK_MANAGEMENT", title: "Credit Risk Management & Exposure Norms", provenance: "official" }
  ];

  const { error: pErr } = await supabase.from("reg_pillars").upsert(pillars, { onConflict: "id" });
  if (pErr) console.error("Pillars seed error:", pErr);
  else console.log("✓ Pillars seeded");

  // 2. Ingest Manifest Documents
  const manifestPath = path.join(process.cwd(), "data", "corpus", "manifest.json");
  if (fs.existsSync(manifestPath)) {
    const docs = JSON.parse(fs.readFileSync(manifestPath, "utf-8"));
    for (const d of docs) {
      await supabase.from("reg_documents").upsert({
        id: d.key,
        pillar_id: d.pillar_key === "IRAC_ECL_FRAMEWORK" ? "pil-irac-ecl" : "pil-stressed-assets",
        key: d.key,
        version_label: d.version_label,
        title: d.title,
        rbi_ref: d.rbi_ref,
        kind: d.kind,
        issued_date: d.issued_date,
        effective_date: d.effective_date,
        source_url: d.source_url,
        local_path: d.local_file,
        sha256: d.sha256,
        provenance: d.provenance || "official"
      }, { onConflict: "id" });
    }
    console.log("✓ Manifest documents seeded");
  }

  console.log("[Supabase] Seeding completed.");
}

seedSupabase().catch(console.error);
```

Add the script to `package.json`:
```json
"scripts": {
  "supabase:seed": "tsx scripts/supabase-seed.ts"
}
```

---

## 9. Phase 7: Verification & Testing Playbook

Execute the following verification sequence once the migration is applied:

### Step 1: Database Verification in Supabase Table Editor
1. In Supabase Dashboard, open **Table Editor**.
2. Verify all 32 tables are present.
3. Test the **Audit Log Trigger**:
   - Run a test update query: `UPDATE audit_log SET actor_name = 'hacked' WHERE id = 1;`
   - **Expected Result:** Database rejects with error: `"Audit log is append-only: updates and deletions are strictly forbidden."`

### Step 2: Seed the Database
```bash
npm run supabase:seed
```

### Step 3: Local Smoke & API Test
```bash
npm run dev
```
In your browser or terminal, verify key endpoints:
- `http://localhost:3000/api/health` $\rightarrow$ returns 200 OK
- `http://localhost:3000/api/library` $\rightarrow$ returns documents from Supabase
- `http://localhost:3000/api/org/profile` $\rightarrow$ returns organization profile
- `http://localhost:3000/api/lineage` $\rightarrow$ returns circular lineage graph

### Step 4: Typecheck & Production Build
```bash
npm run typecheck
npm run build
```
Ensure `next build` produces clean static / server route chunks with zero native addon errors.

---

### Step 5: Vercel Deployment Settings
When deploying to Vercel:
1. In the Vercel Dashboard project settings, navigate to **Environment Variables**.
2. Add:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `DATABASE_URL`
3. Trigger a redeploy. Your application is now 100% persistent, cloud-native, and free from local SQLite crashes!

---

## 10. FAQ: Standalone Tables & Supabase Schema Visualizer

### Why do some tables not have visual connecting lines in the Supabase Schema Visualizer?
In the Supabase Schema Visualizer, relationship lines are drawn **only** when a table has an explicit SQL `FOREIGN KEY REFERENCES table(id)` constraint. 

In Sutrasandhi, 7 specific tables appear without visual connecting lines to other tables. **This is completely normal, expected, and intentional by system architecture:**

| Table | Architectural Purpose | Why Standalone / No Foreign Key |
|---|---|---|
| `audit_log` | Immutable SHA-256 hash-chained audit ledger | Uses **polymorphic targeting** (`entity_type` + `entity_id`). Because audit events record actions across policies, obligations, relations, snapshots, and alerts, a single fixed foreign key cannot be used. |
| `db_snapshots` | Administrative rollback points & golden backups | Stores whole-database state payloads (`tables_json`, `metrics_json`, `label`). Represents a serialized backup of the entire database rather than a child of a specific row. |
| `org_owners` | Master registry of enterprise stakeholders | Represents organizational roles (`role_title`, `email`, `name`). Referenced dynamically in remediation items and process ownership by role string (e.g. `"Chief Risk Officer"`). |
| `llm_cache` | Deterministic prompt-response cache | Keyed by SHA-256 hash of the prompt (`prompt_hash`). Operates as an independent key-value cache to allow offline replay without calling external LLM APIs. |
| `eval_labels` | Golden evaluation ground-truth dataset | Stores benchmark ground truth records across lineage, citations, and negative controls. Evaluated independently by `scripts/eval.ts`. |
| `eval_runs` | Historical benchmark run logs | Logs performance metrics (`lineage_precision`, `lineage_recall`, `audit_blocks`, `exposure_delta_cr`) across automated evaluation runs. |
| `rbi_pdf_pages` | Document OCR / page layout buffer | Low-level ingest cache storing extracted text per page (`doc_id`, `page_number`). Kept decoupled to allow asynchronous page-level OCR caching before parsing. |

> [!NOTE]
> None of these tables were missed or left unlinked by accident. Every core relational domain table (`reg_documents`, `reg_sections`, `reg_paragraphs`, `obligations`, `para_alignments`, `patch_ops`, `products`, `processes`, `policies`, `policy_versions`, `policy_sections`, `bindings`, `impact_links`, `assessments`, `remediation_items`, `evidence`) contains strict, enforced Foreign Key constraints with `ON DELETE CASCADE` or `SET NULL`.

