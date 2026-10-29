import fs from "fs";
import path from "path";
import crypto from "crypto";
import { getDb, getDbPath, closeDb } from "./connection";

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

export function createSnapshot(label: string, createdBy: string = "system"): SnapshotMeta {
  const db = getDb();
  const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
  const safeLabel = label.replace(/[^a-zA-Z0-9_-]/g, "_");
  const filename = `${timestamp}_${safeLabel}.sqlite`;
  const destPath = path.join(getSnapshotsDir(), filename);

  // Checkpoint WAL to flush all transactions to the main database file
  db.pragma("wal_checkpoint(TRUNCATE)");

  // Use native backup API if available, or copy file
  try {
    // better-sqlite3 backup returns a promise
    (db as unknown as { backup: (path: string) => void }).backup(destPath);
  } catch {
    // Fallback to copy
    const srcPath = getDbPath();
    fs.copyFileSync(srcPath, destPath);
  }

  // Compute SHA256 of snapshot file
  const buffer = fs.readFileSync(destPath);
  const sha256 = crypto.createHash("sha256").update(buffer).digest("hex");

  const snapshotMeta: SnapshotMeta = {
    id: `snap_${timestamp}_${safeLabel}`,
    label,
    filePath: destPath,
    sha256,
    createdAt: new Date().toISOString(),
    createdBy,
  };

  // Record snapshot in database if db_snapshots table exists
  try {
    db.prepare(`
      INSERT INTO db_snapshots (id, label, file_path, sha256, created_at, created_by)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(
      snapshotMeta.id,
      snapshotMeta.label,
      snapshotMeta.filePath,
      snapshotMeta.sha256,
      snapshotMeta.createdAt,
      snapshotMeta.createdBy
    );
  } catch {
    // Table may not yet exist in early bootstrapping; metadata is also recorded on disk
  }

  // Save meta json alongside snapshot
  fs.writeFileSync(
    destPath + ".json",
    JSON.stringify(snapshotMeta, null, 2),
    "utf-8"
  );

  return snapshotMeta;
}

export function listSnapshots(): SnapshotMeta[] {
  const dir = getSnapshotsDir();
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

export function restoreSnapshot(snapshotId: string): boolean {
  const snapshots = listSnapshots();
  const snapshot = snapshots.find((s) => s.id === snapshotId || s.filePath.includes(snapshotId));

  if (!snapshot || !fs.existsSync(snapshot.filePath)) {
    throw new Error(`Snapshot not found: ${snapshotId}`);
  }

  // Close active connection before replacing the database file
  closeDb();

  const currentDbPath = getDbPath();
  const walPath = `${currentDbPath}-wal`;
  const shmPath = `${currentDbPath}-shm`;

  if (fs.existsSync(walPath)) fs.unlinkSync(walPath);
  if (fs.existsSync(shmPath)) fs.unlinkSync(shmPath);

  fs.copyFileSync(snapshot.filePath, currentDbPath);

  // Re-open DB to verify and set WAL mode
  getDb();

  return true;
}
