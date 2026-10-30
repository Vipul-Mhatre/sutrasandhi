import { createClient, SupabaseClient } from "@supabase/supabase-js";
import fs from "fs";
import path from "path";

let supabaseAdmin: SupabaseClient | null = null;

function loadEnvIfNeeded() {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL) {
    const cwd = process.cwd();
    const envLocal = path.join(cwd, ".env.local");
    const envDev = path.join(cwd, ".env.development");
    const env = path.join(cwd, ".env");

    if (fs.existsSync(envLocal) && typeof process.loadEnvFile === "function") {
      try { process.loadEnvFile(envLocal); } catch {}
    } else if (fs.existsSync(envDev) && typeof process.loadEnvFile === "function") {
      try { process.loadEnvFile(envDev); } catch {}
    } else if (fs.existsSync(env) && typeof process.loadEnvFile === "function") {
      try { process.loadEnvFile(env); } catch {}
    }
  }
}

/**
 * Returns a privileged Supabase client for Server-Side Route Handlers and CLI scripts.
 * Uses SUPABASE_SERVICE_ROLE_KEY to bypass Row-Level Security where required.
 */
export function getSupabase(): SupabaseClient {
  if (supabaseAdmin) return supabaseAdmin;

  loadEnvIfNeeded();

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
