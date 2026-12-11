import { isUtf8 } from "node:buffer";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { Pool } from "pg";
import { z } from "zod";
import { catalogId, CatalogInputError, parseBatch } from "../src/server/catalog/contract.ts";
import { exportCatalog, importCatalog } from "../src/server/catalog/repository.ts";

z.config(z.locales.pt());

class CommandError extends Error {}

async function withDatabase<T>(run: (db: NodePgDatabase) => Promise<T>) {
  const connectionString = process.env.DATABASE_URL_UNPOOLED;
  if (!connectionString) throw new CommandError("Defina DATABASE_URL_UNPOOLED para a manutenção do catálogo.");
  const pool = new Pool({ connectionString, connectionTimeoutMillis: 5_000 });
  try {
    return await run(drizzle(pool));
  } finally {
    await pool.end();
  }
}

async function readBatch(file: string) {
  const raw = await readFile(file).catch(() => {
    throw new CatalogInputError(file, ["$: não foi possível ler o arquivo."]);
  });
  if (!isUtf8(raw)) {
    let line = 1;
    let start = 0;
    for (let end = raw.indexOf("\n"); end !== -1; end = raw.indexOf("\n", start)) {
      if (!isUtf8(raw.subarray(start, end))) break;
      line++;
      start = end + 1;
    }
    throw new CatalogInputError(file, [`linha ${line}: o arquivo precisa estar em UTF-8 válido.`]);
  }
  try {
    return JSON.parse(raw.toString("utf8")) as unknown;
  } catch (error) {
    const position = error instanceof SyntaxError ? /line (\d+) column (\d+)/.exec(error.message) : null;
    const location = position ? `linha ${position[1]}, coluna ${position[2]}` : "$";
    throw new CatalogInputError(file, [`${location}: JSON inválido.`]);
  }
}

function revisionOption(value: unknown, origin: string) {
  const revision = catalogId.safeParse(value);
  if (!revision.success) {
    throw new CatalogInputError(origin, ["--revision: informe um identificador minúsculo de até 96 caracteres, separado por hífens."]);
  }
  return revision.data;
}

const [command, ...args] = process.argv.slice(2);
let origin = "catálogo";

async function main() {
  const revision = { type: "string" } as const;
  switch (command) {
    case "migrate": {
      parseArgs({ args });
      await withDatabase((db) => migrate(db, { migrationsFolder: fileURLToPath(new URL("../drizzle/", import.meta.url)) }));
      console.log("Migrações aplicadas.");
      break;
    }
    case "import": {
      const { positionals, values } = parseArgs({
        args, allowPositionals: true, options: { revision, "dry-run": { type: "boolean" } },
      });
      if (positionals.length !== 1) throw new CommandError("Use catalog:import <arquivo.json> --revision <id> [--dry-run].");
      const [file] = positionals;
      origin = file;
      const id = revisionOption(values.revision, file);
      const batch = parseBatch(file, await readBatch(file));
      const result = await withDatabase((db) => importCatalog(db, file, id, batch, values["dry-run"] ?? false));
      console.log(JSON.stringify(result));
      break;
    }
    case "export": {
      const { values } = parseArgs({ args, options: { revision } });
      const id = values.revision === undefined ? undefined : revisionOption(values.revision, "exportação");
      const result = await withDatabase((db) => exportCatalog(db, id));
      if (!result) throw new CommandError(id ? `Revisão "${id}" inexistente.` : "Nenhuma revisão publicada.");
      console.log(JSON.stringify(result, null, 2));
      break;
    }
    default:
      throw new CommandError("Use catalog:migrate, catalog:import ou catalog:export.");
  }
}

function databaseError(error: unknown) {
  const cause = error instanceof Error && error.cause ? error.cause : error;
  if (typeof cause !== "object" || cause === null) return "Falha na operação do PostgreSQL.";
  const code = "code" in cause && typeof cause.code === "string" && /^[A-Z0-9_]+$/.test(cause.code) ? cause.code : null;
  const constraint = "constraint" in cause && typeof cause.constraint === "string" && /^[a-z0-9_]+$/.test(cause.constraint) ? cause.constraint : null;
  return `Falha na operação do PostgreSQL${code ? ` (${[code, constraint].filter(Boolean).join(", ")})` : ""}.`;
}

try {
  await main();
} catch (error) {
  if (error instanceof CatalogInputError || error instanceof CommandError ||
      (error instanceof TypeError && "code" in error && String(error.code).startsWith("ERR_PARSE_ARGS_"))) {
    console.error(error.message);
  } else {
    console.error(`${origin}: ${databaseError(error)}`);
  }
  process.exitCode = 1;
}
