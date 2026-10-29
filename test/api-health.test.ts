import { describe, it, expect } from "vitest";
import { GET } from "../app/api/health/route";

describe("Health Check API (/api/health)", () => {
  it("returns app status, snapshot id, and migration version", async () => {
    const res = await GET();
    const data = await res.json();

    expect(res.status).toBe(200);
    expect(data.status).toBe("ok");
    expect(data.app).toBe("Sutrasandhi");
    expect(data.version).toBe("0.1.0");
    expect(data.latestSnapshotId).toBeDefined();
    expect(data.migrationVersion).toBeGreaterThanOrEqual(1);
    expect(data.entity).toBe("Demo Bank (synthetic)");
  });
});

