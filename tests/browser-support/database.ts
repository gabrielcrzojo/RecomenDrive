import { readFile } from "node:fs/promises";
import { Pool } from "pg";
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { parseBatch } from "../../src/server/catalog/contract.ts";
import { importCatalog } from "../../src/server/catalog/repository.ts";

export async function setupCatalog(name: string, expansion: boolean) {
  if (!/^rd_e2e_[a-f0-9]{32}$/.test(name)) throw new Error("Nome de banco de teste inválido.");
  const url = new URL(process.env.TEST_DATABASE_URL!);
  const admin = new Pool({ connectionString: url.href });
  const cleanup = async () => {
    try { await admin.query(`DROP DATABASE "${name}" WITH (FORCE)`); }
    finally { await admin.end(); }
  };
  try {
    await admin.query(`CREATE DATABASE "${name}"`);
  } catch (error) {
    await admin.end();
    throw error;
  }
  url.pathname = "/" + name;
  const pool = new Pool({ connectionString: url.href });
  try {
    const db = drizzle(pool);
    await migrate(db, { migrationsFolder: "drizzle" });
    const path = "data/curadoria/amostra-br-2026-2027.json";
    await importCatalog(db, path, "rd-04-amostra-br-2", parseBatch(path, JSON.parse(await readFile(path, "utf8"))), false);
    if (!expansion) {
      await pool.query(await readFile("scripts/rd18-limits.sql", "utf8"));
      await pool.query("INSERT INTO demo_limits.policy (per_client, per_minute, per_day) VALUES (100, 100, 200)");
    } else {
      const path = "data/curadoria/ampliacao-rd-11.json";
      await importCatalog(db, path, "rd-11-br-1", parseBatch(path, JSON.parse(await readFile(path, "utf8"))), false);
    }
  } catch (error) {
    await cleanup();
    throw error;
  } finally { await pool.end(); }
  return cleanup;
}

export default async function setup() {
  const baseline = await setupCatalog(process.env.RD_E2E_DATABASE!, false);
  const expansionName = process.env.RD_E2E_RD11_DATABASE;
  if (!expansionName) return baseline;
  try {
    const expansion = await setupCatalog(expansionName, true);
    return async () => {
      try { await expansion(); }
      finally { await baseline(); }
    };
  } catch (error) {
    await baseline();
    throw error;
  }
}
