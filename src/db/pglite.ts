import { PGlite } from "@electric-sql/pglite";
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";

const root = path.resolve(__dirname, "../..");

/** Crea una BD en memoria con stubs de Supabase y todas las migraciones aplicadas. */
export async function createTestDb() {
  const db = new PGlite();
  await db.exec(readFileSync(path.join(__dirname, "supabase-stubs.sql"), "utf8"));
  const dir = path.join(root, "supabase/migrations");
  for (const f of readdirSync(dir).filter((n) => n.endsWith(".sql")).sort()) {
    await db.exec(readFileSync(path.join(dir, f), "utf8"));
  }
  return db;
}

/** Ejecuta consultas como un usuario autenticado (o anon si uid es null). */
export async function asUser<T>(db: PGlite, uid: string | null, fn: () => Promise<T>) {
  await db.exec(`set role ${uid ? "authenticated" : "anon"}; select set_config('request.jwt.claim.sub', '${uid ?? ""}', false);`);
  try {
    return await fn();
  } finally {
    await db.exec(`reset role; select set_config('request.jwt.claim.sub', '', false);`);
  }
}
