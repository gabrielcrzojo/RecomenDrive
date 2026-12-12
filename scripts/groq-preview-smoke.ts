import { isDeepStrictEqual } from "node:util";
import { Client } from "pg";
import { createGroqInterpreter } from "../src/server/groq/interpreter.ts";

let stage = "configuração de Preview";

async function smoke() {
  if (process.env.VERCEL_ENV !== "preview" || process.env.AI_ENABLED !== "true"
    || !process.env.GROQ_API_KEY || !process.env.DATABASE_URL) {
    throw new Error("Configuração de Preview incompleta");
  }
  stage = "conexão com o PostgreSQL";
  const client = new Client({ connectionString: process.env.DATABASE_URL, connectionTimeoutMillis: 4000, statement_timeout: 4000 });
  await client.connect();
  try {
    stage = "leitura da revisão e dos privilégios do catálogo";
    const { rows: [access] } = await client.query(`
      SELECT (SELECT revision_id FROM public.catalog_publication WHERE singleton) AS revision,
        NOT EXISTS (
          SELECT FROM pg_catalog.pg_tables t
          WHERE t.schemaname = 'public' AND starts_with(t.tablename, 'catalog_')
          AND (has_table_privilege(format('%I.%I', t.schemaname, t.tablename), 'INSERT,UPDATE,DELETE,TRUNCATE,TRIGGER,REFERENCES')
            OR has_any_column_privilege(format('%I.%I', t.schemaname, t.tablename), 'INSERT,UPDATE,REFERENCES'))
        ) AND NOT has_schema_privilege('public', 'CREATE')
        AND (SELECT bool_and(has_table_privilege(name, 'SELECT')) FROM unnest(ARRAY[
          'public.catalog_publication','public.catalog_versions','public.catalog_models','public.catalog_sources','public.catalog_evidence'
        ]) AS tables(name)) AS read_only
    `);
    stage = "revisão curada e credencial sem escrita";
    if (!access.read_only || access.revision !== "rd-04-amostra-br-2") throw new Error("Pré-condições do catálogo");
    stage = "interpretação do pedido sintético";
    const interpret = createGroqInterpreter(() => ({
      enabled: true, key: process.env.GROQ_API_KEY, model: process.env.GROQ_MODEL?.trim() || undefined,
    }));
    const answer = await interpret("Automático até R$ 130 mil e porta-malas grande");
    const expected = { maxPriceCents: 13_000_000, transmission: "automatic", priorities: ["luggage_space"] };
    if (answer.status === "interpreted") {
      console.info({ event: "groq.preview_smoke", revision: access.revision, status: answer.status, filters: answer.filters });
    }
    if (answer.status !== "interpreted" || !isDeepStrictEqual(answer.filters, expected)) throw new Error("Filtros divergentes");
  } finally {
    await client.end();
  }
}

smoke().catch(() => {
  console.error("Smoke da Groq falhou na etapa:", stage);
  process.exitCode = 1;
});
