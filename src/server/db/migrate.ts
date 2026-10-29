import fs from "fs";
import path from "path";
import { getDb } from "./connection";

export function runMigrations(): number {
  const db = getDb();

  // Create migration tracking table if not exists
  db.exec(`
    CREATE TABLE IF NOT EXISTS _schema_migrations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      filename TEXT UNIQUE NOT NULL,
      applied_at TEXT NOT NULL
    );
  `);

  const migrationsDir = path.resolve(process.cwd(), "db", "migrations");
  if (!fs.existsSync(migrationsDir)) {
    fs.mkdirSync(migrationsDir, { recursive: true });
    return 0;
  }

  const files = fs
    .readdirSync(migrationsDir)
    .filter((f) => f.endsWith(".sql"))
    .sort();

  let count = 0;
  const isAppliedStmt = db.prepare("SELECT 1 FROM _schema_migrations WHERE filename = ?");
  const recordStmt = db.prepare("INSERT INTO _schema_migrations (filename, applied_at) VALUES (?, ?)");

  for (const file of files) {
    const applied = isAppliedStmt.get(file);
    if (!applied) {
      const sql = fs.readFileSync(path.join(migrationsDir, file), "utf-8");
      db.transaction(() => {
        db.exec(sql);
        recordStmt.run(file, new Date().toISOString());
      })();
      count++;
    }
  }

  return count;
}

