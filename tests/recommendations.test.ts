import assert from "node:assert/strict";
import { test } from "node:test";
import { automaticTypes, filters, parseBody, request, response } from "../src/recommendations/contract.ts";
import { evaluate, type SearchCatalog } from "../src/recommendations/evaluate.ts";
import { mockInterpreter } from "../src/recommendations/mock.ts";
import { fixtures } from "./fixtures/recommendations.ts";

const encode = (value: unknown) => Buffer.from(JSON.stringify(value));
const text = (query: string) => encode({ mode: "text", query });

test("tabela offline valida cada pedido, chamada de serviço e resposta HTTP", async () => {
  for (const { input, expected } of fixtures) {
    const calls: string[] = [];
    const body = expected.body;
    const search: SearchCatalog = async filters => {
      calls.push("catalog");
      if (body.status !== "ok" && body.status !== "empty") throw new Error("Catálogo indisponível");
      assert.deepEqual(filters, body.filters);
      return body;
    };
    const parsed = request.safeParse(input);
    assert.equal(parsed.success, expected.http !== 400);
    const actual = await evaluate(encode(input), async query => {
      calls.push("interpreter");
      return mockInterpreter(query);
    }, search);
    assert.deepEqual(response.parse(actual), response.parse(expected), JSON.stringify(input));
    const expectedCalls = [];
    if (parsed.success && parsed.data.mode === "text") expectedCalls.push("interpreter");
    if (body.status === "ok" || body.status === "empty" || (body.status === "error" && body.code === "catalog_unavailable")) {
      expectedCalls.push("catalog");
    }
    assert.deepEqual(calls, expectedCalls);
  }
});

test("fronteiras inclusivas de pontos de código e bytes UTF-8", () => {
  for (const query of [" á ", "á".repeat(500), "🚙".repeat(500)]) {
    assert.deepEqual(parseBody(text(query)), { mode: "text", query: query.trim() });
  }
  const exact = Buffer.alloc(4096, " ");
  text("elétrico").copy(exact);
  assert.deepEqual(parseBody(exact), { mode: "text", query: "elétrico" });
  assert.throws(() => parseBody(Buffer.concat([exact, Buffer.from(" ")])));
});

test("entradas inválidas retornam 400 antes dos serviços", async () => {
  let calls = 0;
  const invalid = [text(" \n "), text("á".repeat(501)), text("\ud800"), Buffer.from("{"), Buffer.from([0xff]),
    Buffer.alloc(4097), encode(null), encode([]), encode({ mode: "text", filters: {}, query: "SUV" }),
    encode({ mode: "manual", filters: {}, query: "SUV" }), encode({ mode: "manual" }),
    ...[{ transmission: "qualquer" }, { minSeats: null }, { uf: "SP" }, { minSeats: 0 }, { minPayloadKg: -1 },
      { maxPriceCents: 2147483648 }, { maxPriceCents: 10.1 }, { priorities: ["lower_price", "lower_price"] },
      { priorities: ["urban_size", "city_efficiency", "lower_price", "cargo_capacity"] },
    ].map(filters => encode({ mode: "manual", filters }))];
  for (const bytes of invalid) {
    const actual = await evaluate(bytes, async query => { calls++; return mockInterpreter(query); },
      async () => { calls++; throw new Error("Consulta inesperada"); });
    assert.deepEqual(response.parse(actual), { http: 400, body: { status: "error", code: "invalid_request" } });
  }
  assert.equal(calls, 0);
  filters.parse({ maxPriceCents: 2147483647, minSeats: 1, minPayloadKg: 0, requiresIsofix: false,
    priorities: ["urban_size", "lower_price", "cargo_capacity"] });
});

test("falha do catálogo quando a resposta corresponde a outros filtros", async () => {
  const { body } = fixtures[0].expected;
  assert.ok(body.status === "ok");
  const actual = await evaluate(encode({ mode: "manual", filters: { minSeats: 7 } }), mockInterpreter, async () => body);
  assert.deepEqual(actual, { http: 503, body: { status: "error", code: "catalog_unavailable" } });
});

test("um intérprete sem critério útil não dispara consulta textual, mesmo com falso ou lista vazia", async t => {
  const search = t.mock.fn(async () => { throw new Error("Consulta inesperada"); });
  for (const filters of [{}, { requiresIsofix: false }, { priorities: [] }]) {
    const result = await evaluate(text("Quero um carro"), async () => ({ status: "interpreted", filters }), search);
    assert.ok(result.body.status === "clarification");
    assert.equal(result.body.question.code, "unrecognized_query");
  }
  assert.equal(search.mock.callCount(), 0);
  await evaluate(encode({ mode: "manual", filters: {} }), mockInterpreter, search);
  assert.equal(search.mock.callCount(), 1);
});

test("o prazo comum interrompe a etapa em andamento e mantém a falha tipada", async t => {
  const query = text("Automático até R$ 130 mil e porta-malas grande");
  const pending = new Promise<never>(() => {});
  const interpreterDeadline = new AbortController();
  const search = t.mock.fn(async () => { throw new Error("Consulta inesperada"); });
  const ai = await evaluate(query, async (_, signal) => {
    assert.equal(signal, interpreterDeadline.signal);
    interpreterDeadline.abort();
    return pending;
  }, search, interpreterDeadline.signal);
  assert.deepEqual(ai, { http: 503, body: { status: "error", code: "ai_unavailable" } });
  assert.equal(search.mock.callCount(), 0);

  const catalogDeadline = new AbortController();
  const catalog = await evaluate(query, mockInterpreter, async (_, signal) => {
    assert.equal(signal, catalogDeadline.signal);
    catalogDeadline.abort();
    return pending;
  }, catalogDeadline.signal);
  assert.deepEqual(catalog, { http: 503, body: { status: "error", code: "catalog_unavailable" } });
  assert.ok(catalogDeadline.signal.aborted);
});

test("rejeita justificativa com código desconhecido e resultado vazio em ok", () => {
  const { body } = fixtures[0].expected;
  assert.ok(body.status === "ok");
  const item = body.results[0];
  assert.equal(response.safeParse({ http: 200, body: { ...body, results: [] } }).success, false);
  const reasons = [{ ...item.reasons[0], code: "desconhecido" }];
  assert.equal(response.safeParse({ http: 200, body: { ...body, results: [{ ...item, reasons }] } }).success, false);
});

test("o contrato aceita a referência de preço somente para vazio nominal comprovado acima do teto", () => {
  const { body } = fixtures[0].expected;
  assert.ok(body.status === "ok");
  const empty = {
    status: "empty", revision: body.revision, results: [], filters: { vehicle: "Tera", maxPriceCents: 9_000_000 },
    coverage: { code: "no_eligible", unverifiedVersions: 0 },
    emptyReason: { code: "above_budget", minimumPrice: body.results[0].price },
  };
  assert.ok(response.safeParse({ http: 200, body: empty }).success);
  for (const invalid of [
    { ...empty, filters: { maxPriceCents: 9_000_000 } },
    { ...empty, filters: { vehicle: "Tera" } },
    { ...empty, filters: { vehicle: "Tera", maxPriceCents: 12_699_000 } },
    { ...empty, coverage: { code: "insufficient_coverage", unverifiedVersions: 1 } },
    { ...empty, results: body.results },
    { ...empty, emptyReason: { code: "above_budget", minimumPrice: { ...body.results[0].price, source: null } } },
  ]) assert.equal(response.safeParse({ http: 200, body: invalid }).success, false);
});

test("automático inclui Tera e Dolphin e exclui manual e automatizado simples", () => {
  assert.deepEqual([...automaticTypes], ["automatic", "cvt", "dual_clutch", "single_speed"]);
});

test("decisões de cobertura, preço nacional, câmbio e disponibilidade", async () => {
  const { classifyCandidate } = await import("../src/recommendations/eligibility.ts");
  const candidate = {
    active: true, availability: "available", completeRequiredFields: true,
    nationalListPriceCents: 13000000, transmission: "automatic", powertrain: "combustion",
  } as const;
  const criteria = { maxPriceCents: 13000000, transmission: "automatic" } as const;
  const cases = [
    [{}, "confirmed"], [{ completeRequiredFields: false }, "unverified"],
    [{ nationalListPriceCents: null }, "unverified"], [{ nationalListPriceCents: 13000001 }, "excluded"],
    [{ transmission: "single_speed", powertrain: "battery_electric" }, "confirmed"],
    [{ transmission: "cvt" }, "confirmed"], [{ transmission: "dual_clutch" }, "confirmed"],
    [{ transmission: "automated" }, "excluded"], [{ availability: "announced" }, "excluded"],
    [{ availability: "discontinued" }, "excluded"], [{ active: false }, "excluded"],
    [{ nationalListPriceCents: null, transmission: "manual" }, "excluded"],
  ] as const;
  for (const [changes, expected] of cases) {
    assert.equal(classifyCandidate({ ...candidate, ...changes }, criteria), expected);
  }
});


test("considera a propulsão comum ao validar o câmbio específico da alternativa", async () => {
  const search = async () => { throw new Error("Busca inesperada para filtros incompatíveis"); };
  const body = Buffer.from(JSON.stringify({
    mode: "manual", filters: {
      powertrain: "combustion", transmission: "automatic",
      bodyBudgets: [{ bodyType: "suv", maxPriceCents: 12_000_000, transmission: "single_speed" }],
    },
  }));
  assert.deepEqual(await evaluate(body, async () => { throw new Error("Interpretação inesperada"); }, search), {
    http: 400, body: { status: "error", code: "invalid_request" },
  });
});
