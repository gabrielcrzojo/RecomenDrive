import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { isDeepStrictEqual as equal } from "node:util";
import { setTimeout as wait } from "node:timers/promises";
import { Pool } from "pg";
import { drizzle } from "drizzle-orm/node-postgres";
import { z } from "zod";
import setup from "../tests/browser-support/database.ts";
import { filters, questionCode, textQuery } from "../src/recommendations/contract.ts";
import { mockInterpreter } from "../src/recommendations/mock.ts";
import { evaluate } from "../src/recommendations/evaluate.ts";
import { catalogSearch } from "../src/server/catalog/search.ts";
import { createGroqInterpreter } from "../src/server/groq/interpreter.ts";

const base = { id: z.string().regex(/^RD10-\d{2}$/), text: textQuery, filters, rationale: z.string().min(1) };
const label = z.union([
  z.strictObject({ ...base, question: questionCode }),
  z.strictObject({ ...base, revision: z.literal("rd-04-amostra-br-2"), ids: z.array(z.string()).max(3),
    eligible: z.array(z.string()), coverage: z.enum(["complete", "partial_coverage", "no_eligible", "insufficient_coverage"]) }),
]);
const corpus = z.array(label).length(24).parse(JSON.parse(await readFile(new URL("../docs/public/rd-10/corpus.json", import.meta.url), "utf8")));
assert.equal(new Set(corpus.map(row => row.id)).size, 24);
for (const row of corpus) {
  if ("question" in row) continue;
  assert.equal(new Set(row.eligible).size, row.eligible.length, row.id);
  assert.equal(new Set(row.ids).size, row.ids.length, row.id);
  assert.equal(row.ids.length, Math.min(3, row.eligible.length), row.id);
  assert.ok(row.ids.every(id => row.eligible.includes(id)), row.id);
  assert.equal(row.ids.length === 0, ["no_eligible", "insufficient_coverage"].includes(row.coverage), row.id);
}
const mode = process.argv[2] ?? "mock";
assert.ok(["groq", "mock"].includes(mode), "Escolha mock ou groq.");
const model = process.env.GROQ_MODEL || "openai/gpt-oss-20b";
if (mode === "groq") assert.ok(process.env.GROQ_API_KEY?.trim(), "Defina a chave autorizada no ambiente.");
const interpret = mode === "mock" ? mockInterpreter : createGroqInterpreter(() => ({ enabled: true, key: process.env.GROQ_API_KEY, model }));
const database = new URL(process.env.TEST_DATABASE_URL!);
process.env.RD_E2E_DATABASE = "rd_e2e_" + randomUUID().replaceAll("-", "");
const cleanup = await setup();
database.pathname = "/" + process.env.RD_E2E_DATABASE;
const pool = new Pool({ connectionString: database.href });
const search = catalogSearch(drizzle(pool));
let exact = 0, preserved = 0, mandatory = 0, returned = 0, violations = 0, manual = 0, clear = 0;
try {
  console.log("Intérprete:", mode === "mock" ? "mock RD-06" : model);
  for (const [index, row] of corpus.entries()) {
    if (mode === "groq" && index > 0 && index % 10 === 0) await wait(60_000);
    const answer = await interpret(row.text);
    const actual = answer.status === "error" ? {} : answer.filters;
    const expectedQuestion = "question" in row ? row.question : undefined;
    const differences: string[] = [];
    function compare(field: string, expected: unknown, observed: unknown) {
      if (!equal(expected, observed)) {
        differences.push(`${field}: esperado ${JSON.stringify(expected) ?? "ausente"}, recebido ${JSON.stringify(observed) ?? "ausente"}`);
      }
    }
    for (const key of Object.keys({ ...actual, ...row.filters })) {
      compare(key, Reflect.get(row.filters, key), Reflect.get(actual, key));
    }
    if (answer.status === "error") differences.push(answer.code);
    else compare("questionCode", expectedQuestion, answer.status === "clarification" ? answer.question.code : undefined);
    if (!differences.length) exact++;
    let catalog = "sem consulta";
    if ("revision" in row) {
      clear++;
      const required = Object.entries(row.filters).filter(([key]) => key !== "priorities");
      mandatory += required.length;
      preserved += required.filter(([key, value]) => answer.status === "interpreted" && equal(Reflect.get(actual, key), value)).length;
      const request = Buffer.from(JSON.stringify({ mode: "manual", filters: row.filters }));
      const { body } = await evaluate(request, interpret, search);
      if (body.status === "ok" || body.status === "empty") {
        const ids = body.results.map(result => result.versionId);
        returned += ids.length;
        const invalid = ids.filter(id => !row.eligible.includes(id));
        violations += invalid.length;
        if (equal(ids, row.ids) && body.revision === row.revision && body.coverage.code === row.coverage && !invalid.length) {
          manual++;
          catalog = "confere";
        } else catalog = JSON.stringify({ ids, revision: body.revision, coverage: body.coverage.code, invalid });
      } else catalog = JSON.stringify(body);
    }
    console.log(row.id, "|", differences.join(", ") || "confere", "|", catalog);
  }
  console.log(`Extração/esclarecimento: ${exact}/24. Obrigatórios preservados: ${preserved}/${mandatory}. Consultas conformes: ${manual}/${clear}. Violações por versão retornada: ${violations}/${returned}.`);
  if (manual !== clear || violations || (mode === "groq" && (exact < 22 || preserved !== mandatory))) process.exitCode = 1;
} finally {
  await pool.end();
  await cleanup();
}
