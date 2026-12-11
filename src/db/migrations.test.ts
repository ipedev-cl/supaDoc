import { describe, expect, it } from "vitest";
import { createTestDb } from "./pglite";

describe("migraciones", () => {
  it("se aplican sin errores", async () => {
    const db = await createTestDb();
    const r = await db.query<{ n: number }>("select count(*)::int as n from public.documents");
    expect(r.rows[0].n).toBe(0);
  });
});
