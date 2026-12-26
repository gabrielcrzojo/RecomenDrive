import assert from "node:assert/strict";
import { createHash, randomUUID } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import { isDeepStrictEqual as equal } from "node:util";
import { setTimeout as wait } from "node:timers/promises";
import { Client } from "pg";
import { drizzle } from "drizzle-orm/node-postgres";
import { z } from "zod";
import setup from "../tests/browser-support/database.ts";
import { filters, questionCode, textQuery, exclusionFields, type Filters } from "../src/recommendations/contract.ts";
import { mockInterpreter } from "../src/recommendations/mock.ts";
import { evaluate } from "../src/recommendations/evaluate.ts";
import { catalogSearch } from "../src/server/catalog/search.ts";
import { createGroqInterpreter, defaultGroqModel } from "../src/server/groq/interpreter.ts";
import { createHybridInterpreter, interpretByRules } from "../src/server/interpretation-rules.ts";
import { logPilotRun, mlflowConfig } from "../src/server/mlflow.ts";
import { assessManualQuery } from "./pilot-report.ts";

const base = { text: textQuery, filters, rationale: z.string().min(1) };
const rd10 = { ...base, id: z.string().regex(/^RD10-\d{2}$/) };
const label = z.union([
  z.strictObject({ ...rd10, question: questionCode }),
  z.strictObject({ ...rd10, revision: z.literal("rd-04-amostra-br-2"), ids: z.array(z.string()).max(3),
    eligible: z.array(z.string()), coverage: z.enum(["complete", "partial_coverage", "no_eligible", "insufficient_coverage"]) }),
]);
const newLabel = z.strictObject({
  ...base,
  id: z.string().regex(/^(?:EXT|EXC|TET)-\d{2}$/),
  category: z.enum(["paraphrase", "negation", "ambiguity", "exclusion"]),
  question: questionCode.optional(),
});
const combinedLabel = z.strictObject({
  ...base,
  id: z.string().regex(/^(?:UNI|CAM)-\d{2}$/),
  expectedIds: z.array(z.string()).max(3),
});
const historicalLabels = z.array(newLabel).nonempty();
const catalogLabels = z.array(combinedLabel).nonempty();
const datasets = {
  rd10: { file: "corpus.json", label: "RD-10", schema: z.array(label).length(24), catalog: "manual", batch: 10 },
  rd17: { file: "corpus.json", label: "RD-17 · política de esclarecimento", schema: z.array(label).length(24), catalog: "manual", batch: 10 },
  "fora-rd10": { file: "fora-rd10.json", label: "Fora da RD-10", schema: historicalLabels, catalog: "none", batch: 10 },
  exclusoes: { file: "exclusoes.json", label: "Exclusões e ambiguidades", schema: historicalLabels, catalog: "none", batch: 5 },
  "tetos-condicionais": { file: "tetos-condicionais.json", label: "Tetos por carroceria", schema: historicalLabels, catalog: "none", batch: 4 },
  "tetos-combinados": { file: "tetos-combinados.json", label: "Busca com tetos combinados", schema: catalogLabels, catalog: "text", batch: 10 },
  "cambios-por-carroceria": { file: "cambios-por-carroceria.json", label: "Busca com câmbio e teto por carroceria", schema: catalogLabels, catalog: "text", batch: 10 },
} as const;
const dataset = z.enum(Object.keys(datasets) as [keyof typeof datasets, ...(keyof typeof datasets)[]]).parse(process.argv[3] ?? "rd10");
const selected = datasets[dataset];
const historical = selected.schema === historicalLabels;
const combinedSearch = selected.catalog === "text";
const original = await readFile(new URL(`../docs/public/rd-10/${selected.file}`, import.meta.url), "utf8");
// A RD-17 reutiliza os pedidos históricos e muda somente a expectativa do caso contextual.
const corpusJson = dataset === "rd17" ? JSON.stringify(z.array(label).parse(JSON.parse(original)).map(row =>
  row.id === "RD10-02" ? { id: row.id, text: row.text, filters: {}, question: "unrecognized_query",
    rationale: "O contexto sozinho não fornece um critério verificável." } : row)) : original;
const corpus = selected.schema.parse(JSON.parse(corpusJson));
assert.equal(new Set(corpus.map(row => row.id)).size, corpus.length);
assert.equal(new Set(corpus.map(row => row.text)).size, corpus.length);
for (const row of corpus) {
  if ("expectedIds" in row) assert.equal(new Set(row.expectedIds).size, row.expectedIds.length, row.id);
  if (!("revision" in row)) continue;
  assert.equal(new Set(row.eligible).size, row.eligible.length, row.id);
  assert.equal(new Set(row.ids).size, row.ids.length, row.id);
  assert.equal(row.ids.length, Math.min(3, row.eligible.length), row.id);
  assert.ok(row.ids.every(id => row.eligible.includes(id)), row.id);
  assert.equal(row.ids.length === 0, ["no_eligible", "insufficient_coverage"].includes(row.coverage), row.id);
}
const modes = z.enum(["mock", "rules", "groq", "hybrid", "compare"]);
const mode = modes.parse(process.argv[2] ?? "mock");
const reportPath = process.env.RD16_REPORT;
if (reportPath) assert.ok(dataset === "rd10" && mode !== "compare", "Use um único modo com o corpus RD-10.");
if (dataset !== "rd10") assert.notEqual(mode, "mock", "Use rules, groq, hybrid ou compare no conjunto externo.");
const model = process.env.GROQ_MODEL?.trim() || defaultGroqModel;
const key = process.env.GROQ_API_KEY?.trim();
if (mode === "groq" || mode === "hybrid" || mode === "compare") assert.ok(key, "Defina a chave autorizada no ambiente.");
const tracking = mlflowConfig();
const comparisonId = mode === "compare" ? randomUUID() : undefined;
const corpusHash = createHash("sha256").update(corpusJson).digest("hex");
async function openCatalog() {
  const database = new URL(process.env.TEST_DATABASE_URL!);
  process.env.RD_E2E_DATABASE = "rd_e2e_" + randomUUID().replaceAll("-", "");
  const cleanup = await setup();
  database.pathname = "/" + process.env.RD_E2E_DATABASE;
  // Aguarde o encerramento da conexão antes de remover o banco descartável.
  const client = new Client({ connectionString: database.href });
  try {
    await client.connect();
  } catch (error) {
    await cleanup();
    throw error;
  }
  return {
    search: catalogSearch(drizzle(client)),
    async close() {
      try { await client.end(); }
      finally { await cleanup(); }
    },
  };
}

function comparableFilters(criteria: Filters): Filters {
  if (dataset === "rd10" || dataset === "rd17") return criteria;
  const { requiresIsofix, excludeIsofix, priorities, bodyBudgets, ...remaining } = criteria;
  for (const field of exclusionFields) {
    if (remaining[field]) Object.assign(remaining, { [field]: remaining[field].toSorted() });
  }
  return {
    ...remaining,
    ...(bodyBudgets && { bodyBudgets: bodyBudgets.toSorted((a, b) => a.bodyType.localeCompare(b.bodyType)) }),
    ...(requiresIsofix && { requiresIsofix }),
    ...(excludeIsofix && { excludeIsofix }),
    ...(priorities?.length && { priorities }),
  };
}

const catalogEvaluation = selected.catalog === "none" ? undefined : await openCatalog();
let comparisonCalls = 0;


async function evaluateMode(variant: Exclude<typeof mode, "compare">) {
  const startTime = Date.now();
  const cases = [];
  let exact = 0, preserved = 0, mandatory = 0, returned = 0, violations = 0, manual = 0, clear = 0;
  let textCatalogCases = 0, textCatalogConformant = 0, interpretationErrors = 0;
  let calls = 0, rulesResolved = 0, callsWithUsage = 0;
  const tokens = { groq_prompt_tokens: 0, groq_completion_tokens: 0, groq_total_tokens: 0 };
  let route: "mock" | "groq" | "rules";
  const snapshot = () => ({
    interpretation_exact: exact,
    interpretation_errors: interpretationErrors,
    groq_calls: calls,
    groq_calls_avoided: rulesResolved,
    groq_calls_with_usage: callsWithUsage,
    ...tokens,
  });
  type Group = ReturnType<typeof snapshot> & { interpretation_cases: number };
  const groups = new Map<string, Group>();
  const initial = snapshot();
  const groq = createGroqInterpreter(() => ({ enabled: true, key, model }), (input, init) => {
    calls++;
    comparisonCalls++;
    return fetch(input, init);
  }, usage => {
    callsWithUsage++;
    tokens.groq_prompt_tokens += usage.prompt_tokens;
    tokens.groq_completion_tokens += usage.completion_tokens;
    tokens.groq_total_tokens += usage.total_tokens;
  });
  const pacedGroq: typeof groq = async query => {
    route = "groq";
    if (comparisonCalls > 0 && comparisonCalls % selected.batch === 0) {
      console.log(`Aguardando a janela da Groq após ${selected.batch} chamadas.`);
      await wait(60_000);
    }
    return groq(query);
  };
  const resolve = (query: string) => {
    route = "rules";
    const answer = interpretByRules(query);
    if (answer) rulesResolved++;
    return answer;
  };
  const interpret = variant === "rules"
    ? createHybridInterpreter(async () => ({ status: "error", code: "ai_unavailable" }), resolve)
    : variant === "hybrid" ? createHybridInterpreter(pacedGroq, resolve)
    : variant === "groq" ? pacedGroq : mockInterpreter;
  const interpreterName = variant === "mock" ? "mock RD-06" : variant === "rules" ? "regras locais" : model;

  console.log("Modo:", variant, "| Intérprete:", interpreterName);
  if (historical) console.log("Rótulos históricos: as expectativas refletem o contrato da rodada original.");
  for (const row of corpus) {
    route = "mock";
    const before = snapshot();
    const answer = await interpret(row.text);
    const actual = answer.status === "error" ? {} : comparableFilters(answer.filters);
    const expectedFilters = comparableFilters(row.filters);
    const expectedQuestion = "question" in row ? row.question : undefined;
    const actualQuestion = answer.status === "clarification" ? answer.question.code : undefined;
    const differences: string[] = [];
    function compare(field: string, expected: unknown, observed: unknown) {
      if (!equal(expected, observed)) {
        differences.push(`${field}: esperado ${JSON.stringify(expected) ?? "ausente"}, recebido ${JSON.stringify(observed) ?? "ausente"}`);
      }
    }
    if (answer.status === "error") {
      interpretationErrors++;
      differences.push(variant === "rules" ? "sem cobertura pelas regras" : `indisponível: ${answer.code}`);
    } else {
      for (const key of new Set([...Object.keys(expectedFilters), ...Object.keys(actual)])) {
        compare(key, Reflect.get(expectedFilters, key), Reflect.get(actual, key));
      }
      compare("questionCode", expectedQuestion, actualQuestion);
    }
    const interpretation = answer.status === "error" ? null : differences.length ? "divergente" : "confere";
    if (interpretation === "confere") exact++;
    let catalog = "sem consulta";
    let manualResult: ReturnType<typeof assessManualQuery> | null = null;
    if (catalogEvaluation && "expectedIds" in row) {
      textCatalogCases++;
      // Use a resposta já medida para exercitar a busca textual uma única vez.
      const request = Buffer.from(JSON.stringify({ mode: "text", query: row.text }));
      const { body } = await evaluate(request, async () => answer, catalogEvaluation.search);
      if (body.status === "ok" || body.status === "empty") {
        const ids = body.results.map(result => result.versionId);
        if (body.revision === "rd-04-amostra-br-2" && equal(ids, row.expectedIds) &&
            body.coverage.code === (ids.length ? "complete" : "no_eligible")) {
          textCatalogConformant++;
          catalog = "confere";
        } else catalog = JSON.stringify({ esperado: row.expectedIds, ids, revision: body.revision, coverage: body.coverage.code });
      } else catalog = JSON.stringify(body);
    } else if (catalogEvaluation && "revision" in row) {
      clear++;
      const required = Object.entries(row.filters).filter(([key]) => key !== "priorities");
      mandatory += required.length;
      preserved += required.filter(([key, value]) => answer.status === "interpreted" && equal(Reflect.get(actual, key), value)).length;
      const request = Buffer.from(JSON.stringify({ mode: "manual", filters: row.filters }));
      const { body } = await evaluate(request, interpret, catalogEvaluation.search);
      manualResult = assessManualQuery(row, body);
      if ("ids" in manualResult.observed) {
        returned += manualResult.observed.ids.length;
        violations += manualResult.observed.invalid.length;
      }
      if (manualResult.result === "confere") manual++;
      catalog = manualResult.result === "confere" ? "confere" : JSON.stringify(manualResult.observed);
    }
    if (reportPath) {
      const error = answer.status === "error" ? answer.code : null;
      cases.push({
        id: row.id, route,
        expected: { filters: row.filters, question: expectedQuestion ?? null },
        observed: error ? null : { filters: actual, question: actualQuestion ?? null },
        interpretation,
        operationalError: error ?? manualResult?.operationalError ?? null,
        manual: manualResult,
      });
    }
    if ("category" in row) {
      const after = snapshot();
      const group = groups.get(row.category) ?? { interpretation_cases: 0, ...initial };
      groups.set(row.category, group);
      group.interpretation_cases++;
      for (const field of Object.keys(before) as (keyof typeof before)[]) group[field] += after[field] - before[field];
    }
    console.log(row.id, "|", route, "|", differences.join(", ") || "confere", ...(catalogEvaluation ? ["|", catalog] : []));
  }
  if (combinedSearch) console.log(`Interpretação: ${exact}/${corpus.length}. Consultas textuais conformes: ${textCatalogConformant}/${textCatalogCases}.`);
  else if (!catalogEvaluation) console.log(`Extração/esclarecimento: ${exact}/${corpus.length}.`);
  else console.log(`Extração/esclarecimento: ${exact}/${corpus.length}. Obrigatórios preservados: ${preserved}/${mandatory}. Consultas conformes: ${manual}/${clear}. Violações por versão retornada: ${violations}/${returned}.`);
  if (interpretationErrors) console.log(`Interpretações sem resposta válida: ${interpretationErrors}/${corpus.length}.`);
  const measured = variant === "mock" || variant === "rules" || (calls + rulesResolved === corpus.length && callsWithUsage === calls);
  const catalogPassed = combinedSearch
    ? exact === corpus.length && textCatalogConformant === textCatalogCases
    : !catalogEvaluation || (manual === clear && violations === 0 && (variant === "mock" || (exact >= 22 && preserved === mandatory)));
  const passed = catalogPassed && (variant === "mock" || !interpretationErrors);
  if (reportPath) {
    const report = {
      startedAt: new Date(startTime).toISOString(), mode: variant, interpreter: interpreterName, corpusHash,
      totals: { exact, cases: corpus.length, preserved, mandatory, interpretationErrors, manual, clear, violations, returned },
      cases,
    };
    await writeFile(reportPath, JSON.stringify(report, null, 2) + "\n", { flag: "wx" });
  }
  const realMetrics: Record<string, number> = {};
  if (variant !== "mock") {
    Object.assign(realMetrics, {
      groq_calls: calls,
      groq_calls_avoided: rulesResolved,
      groq_call_avoidance_rate: rulesResolved / corpus.length,
      groq_calls_with_usage: callsWithUsage,
      ...(measured ? tokens : { groq_observed_total_tokens: tokens.groq_total_tokens }),
    });
    console.log(`Groq: ${calls} chamadas, ${rulesResolved} evitadas pelas regras, ${callsWithUsage} com uso reportado.`);
    if (measured) {
      console.log(`Tokens: ${tokens.groq_prompt_tokens} de entrada + ${tokens.groq_completion_tokens} de saída = ${tokens.groq_total_tokens} reportados.`);
    } else {
      console.error(`Medição incompleta: ${tokens.groq_total_tokens} tokens observados nas chamadas com uso reportado.`);
    }
  }

  for (const [category, group] of groups) {
    const { groq_prompt_tokens, groq_completion_tokens, groq_total_tokens, ...counts } = group;
    const complete = group.groq_calls + group.groq_calls_avoided === group.interpretation_cases &&
      group.groq_calls_with_usage === group.groq_calls;
    const metrics = complete
      ? { ...counts, groq_prompt_tokens, groq_completion_tokens, groq_total_tokens }
      : { ...counts, groq_observed_total_tokens: groq_total_tokens };
    for (const [field, value] of Object.entries(metrics)) realMetrics[`${category}_${field}`] = value;
    console.log(category, `| acerto ${group.interpretation_exact}/${group.interpretation_cases} | chamadas ${group.groq_calls} | evitadas ${group.groq_calls_avoided} | tokens ${complete ? groq_total_tokens : "incompletos"}`);
  }

  let logged = true;
  if (tracking) {
    try {
      const runId = await logPilotRun(tracking, `${selected.label} · ${variant}`, startTime, {
        mode: variant,
        interpreter: interpreterName,
        corpus: dataset,
        corpus_sha256: corpusHash,
        labels: historical || dataset === "rd10" ? "historical" : "current",
        ...(catalogEvaluation && { catalog_revision: "rd-04-amostra-br-2" }),
        ...(comparisonId && { comparison_id: comparisonId }),
      }, {
        interpretation_exact: exact,
        interpretation_cases: corpus.length,
        interpretation_errors: interpretationErrors,
        interpretation_accuracy: exact / corpus.length,
        ...(combinedSearch && {
          text_catalog_cases: textCatalogCases,
          text_catalog_conformant: textCatalogConformant,
        }),
        ...(catalogEvaluation && !combinedSearch && {
          mandatory_preserved: preserved,
          mandatory_total: mandatory,
          manual_conformant: manual,
          manual_cases: clear,
          catalog_violations: violations,
          catalog_returned_versions: returned,
        }),
        ...realMetrics,
      }, passed && measured);
      console.log(`MLflow: ${tracking.origin}/#/experiments/${tracking.experimentId}/runs/${runId}`);
    } catch {
      console.error("Não foi possível registrar a execução no MLflow.");
      logged = false;
    }
  }
  return { passed, measured, logged };
}

try {
  if (mode === "compare") {
    console.log("Comparação:", dataset, "|", comparisonId);
    const baseline = await evaluateMode("groq");
    const hybrid = await evaluateMode("hybrid");
    if (!baseline.measured || !baseline.logged || !hybrid.passed || !hybrid.measured || !hybrid.logged) process.exitCode = 1;
  } else {
    const result = await evaluateMode(mode);
    if (!result.passed || !result.measured || !result.logged) process.exitCode = 1;
  }
} finally {
  await catalogEvaluation?.close();
}
