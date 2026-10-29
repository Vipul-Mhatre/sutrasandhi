import { NextResponse } from "next/server";

export async function GET() {
  const version = "0.1.0";
  const llmMode = process.env.LLM_MODE || "replay";
  const dbPath = process.env.DB_PATH || "data/sutrasandhi.db";

  return NextResponse.json({
    status: "ok",
    app: "Sutrasandhi",
    version,
    timestamp: new Date().toISOString(),
    llmMode,
    dbPath,
    latestSnapshotId: "snap_baseline_stable",
    migrationVersion: 1,
    entity: "Demo Bank (synthetic)",
    rulesInForceEngine: "active",
  });
}
