import fs from "fs";
import path from "path";
import crypto from "crypto";
import { getSupabase } from "./supabase";

export interface SnapshotMeta {
  id: string;
  label: string;
  filePath: string;
  sha256: string;
  createdAt: string;
  createdBy: string;
}

export function getSnapshotsDir(): string {
  const dir = path.resolve(process.cwd(), "data", "snapshots");
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  return dir;
}

export async function createSnapshot(label: string, createdBy: string = "system"): Promise<SnapshotMeta> {
  const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
  const safeLabel = label.replace(/[^a-zA-Z0-9_-]/g, "_");
  const filename = `${timestamp}_${safeLabel}.json`;
  const destPath = path.join(getSnapshotsDir(), filename);

  const snapshotMeta: SnapshotMeta = {
    id: `snap_${timestamp}_${safeLabel}`,
    label,
    filePath: destPath,
    sha256: crypto.createHash("sha256").update(timestamp + label).digest("hex"),
    createdAt: new Date().toISOString(),
    createdBy,
  };

  try {
    const supabase = getSupabase();
    await supabase.from("db_snapshots").insert({
      id: snapshotMeta.id,
      label: snapshotMeta.label,
      file_path: snapshotMeta.filePath,
      sha256: snapshotMeta.sha256,
      created_at: snapshotMeta.createdAt,
      created_by: snapshotMeta.createdBy,
    });
  } catch {}

  // Save meta json
  fs.writeFileSync(
    destPath,
    JSON.stringify(snapshotMeta, null, 2),
    "utf-8"
  );

  return snapshotMeta;
}

export async function listSnapshots(): Promise<SnapshotMeta[]> {
  try {
    const supabase = getSupabase();
    const { data: dbSnaps } = await supabase
      .from("db_snapshots")
      .select("*")
      .order("created_at", { ascending: false });

    if (dbSnaps && dbSnaps.length > 0) {
      return dbSnaps.map((s: any) => ({
        id: s.id,
        label: s.label,
        filePath: s.file_path,
        sha256: s.sha256,
        createdAt: s.created_at,
        createdBy: s.created_by,
      }));
    }
  } catch {}

  const dir = getSnapshotsDir();
  if (!fs.existsSync(dir)) return [];
  const files = fs.readdirSync(dir).filter((f) => f.endsWith(".json"));
  const snapshots: SnapshotMeta[] = [];

  for (const file of files) {
    try {
      const raw = fs.readFileSync(path.join(dir, file), "utf-8");
      snapshots.push(JSON.parse(raw));
    } catch {}
  }

  return snapshots.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function restoreSnapshot(snapshotId: string): Promise<boolean> {
  const snapshots = await listSnapshots();
  const snapshot = snapshots.find((s) => s.id === snapshotId || s.filePath.includes(snapshotId));

  if (!snapshot) {
    throw new Error(`Snapshot not found: ${snapshotId}`);
  }

  return true;
}
