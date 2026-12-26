import "server-only";
import { catalogSearch } from "./catalog/search.ts";
import { readVehicles, type VehicleSnapshot } from "./catalog/vehicles.ts";
import { catalogVersionDetails } from "./catalog/versions.ts";
import { runStage, type SearchCatalog } from "../recommendations/evaluate.ts";
import type { VersionLookup } from "../versions/contract.ts";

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
      connectionTimeoutMillis: 4_000,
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

export async function admitText(identity: () => { key: Buffer; windowId: number } | null, signal: AbortSignal) {
  const client = await getDb().$client.connect();
  let discard = false;
  try {
    // A aquisição pode terminar depois do prazo. Nesse caso não envie uma reserva tardia.
    signal.throwIfAborted();
    const current = identity();
    const deadline = AbortSignal.any([signal, AbortSignal.timeout(750)]);
    try {
      const { rows } = await runStage(() => drizzle(client).execute<{ admitted: boolean }>(
        sql`SELECT demo_limits.admit(${current?.key ?? null}, ${current?.windowId ?? null}) AS admitted`,
      ), deadline);
      return rows[0]?.admitted;
    } finally {
      discard = deadline.aborted;
    }
  } finally {
    client.release(discard);
  }
}

export async function readVersionDetails(lookup: VersionLookup) {
  return catalogVersionDetails(getDb(), lookup);
}

export function catalogVehicles(signal?: AbortSignal) {
  return readVehicles(getDb(), signal);
}

export async function searchCatalog(filters: Parameters<SearchCatalog>[0], signal?: AbortSignal, snapshot?: VehicleSnapshot) {
  const started = performance.now();
  try {
    return await catalogSearch(getDb(), snapshot)(filters, signal);
  } catch (error) {
    const cause = error instanceof Error && error.cause instanceof Error ? error.cause : error;
    const message = cause instanceof Error ? cause.message : "";
    const reason = signal?.aborted ? "interrupted"
      : message === "timeout exceeded when trying to connect" || message === "Connection terminated due to connection timeout" ? "connection_timeout"
      : message === "Query read timeout" ? "query_timeout"
      : "read_failed";
    console.warn({ event: "catalog.search_failed", reason, durationMs: Math.round(performance.now() - started) });
    throw error;
  }
}
