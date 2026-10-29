import Database from "better-sqlite3";
import fs from "fs";
import path from "path";

let dbInstance: Database.Database | null = null;

export function getDbPath(): string {
  const customPath = process.env.DB_PATH;
  if (customPath) {
    return path.isAbsolute(customPath) ? customPath : path.join(process.cwd(), "data", path.basename(customPath));
  }
  return path.join(process.cwd(), "data", "sutrasandhi.db");
}

export function getDb(): Database.Database {
  if (dbInstance && dbInstance.open) {
    return dbInstance;
  }

  const dbPath = getDbPath();
  const dir = path.dirname(dbPath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }

  const db = new Database(dbPath);

  // Mandatory Guardrails from B5.1
  db.pragma("journal_mode = WAL");
  db.pragma("busy_timeout = 5000");
  db.pragma("foreign_keys = ON");

  dbInstance = db;
  return db;
}

export function closeDb(): void {
  if (dbInstance && dbInstance.open) {
    dbInstance.close();
    dbInstance = null;
  }
}
