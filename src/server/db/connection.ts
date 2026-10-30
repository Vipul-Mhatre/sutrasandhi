import { getSupabase } from "./supabase";

export function getDbPath(): string {
  return "";
}

/**
 * Legacy SQLite connection stub. Re-routes to Supabase client.
 */
export function getDb(): any {
  return getSupabase();
}

export function closeDb(): void {
  // no-op for Supabase HTTP/pooled connections
}
