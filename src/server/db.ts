import "server-only";
import { catalogSearch } from "./catalog/search.ts";
import type { SearchCatalog } from "../recommendations/evaluate.ts";

import { attachDatabasePool } from "@vercel/functions";
import { sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";

let db: ReturnType<typeof drizzle> | undefined;

function getDb() {
  if (!db) {
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) {
      throw new Error("DATABASE_URL ausente.");
    }

    const databaseUrl = new URL(connectionString);
    // O pg prioriza parâmetros da URL sobre as opções do pool.
    databaseUrl.searchParams.delete("query_timeout");

    const pool = new Pool({
      connectionString: databaseUrl.href,
      connectionTimeoutMillis: 2_500,
      query_timeout: 2_500,
      idleTimeoutMillis: 5_000,
    });
    pool.on("error", () => console.error("Conexão ociosa do PostgreSQL encerrada."));
    attachDatabasePool(pool);
    db = drizzle(pool);
  }

  return db;
}

export async function checkDatabase() {
  await getDb().execute(sql`SELECT 1`);
}

export const searchCatalog: SearchCatalog = (filters, signal) => catalogSearch(getDb())(filters, signal);
