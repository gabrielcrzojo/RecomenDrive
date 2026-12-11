import assert from "node:assert/strict";
import { test } from "node:test";
import { automaticTypes, filters, parseBody, response, type Filters } from "../src/recommendations/contract.ts";
import { evaluate, type SearchCatalog } from "../src/recommendations/evaluate.ts";
import { mockInterpreter } from "../src/recommendations/mock.ts";

const encode = (value: unknown) => Buffer.from(JSON.stringify(value));
const text = (query: string) => encode({ mode: "text", query });
const manual = (filters: Filters) => encode({ mode: "manual", filters });
const revision = "rd-04-amostra-br-2";
const source = {
  id: "vw-tera-tabela-lancamento-2025",
  url: "https://www.autodata.com.br/revistas/flipbook/422-2025-06/files/assets/common/downloads/422-2025-06.pdf#page=45",
};
const tera = {
  versionId: "vw-tera-g1-2026-170-tsi-a6-comfort", name: "Volkswagen Tera Comfort 170 TSI automático",
  modelYear: 2026, price: { amountCents: 12699000, region: "BR" as const, referenceDate: "2025-05-26", source },
  reasons: [{ text: "Preço de tabela de R$ 126.990 dentro do teto de R$ 130 mil.", source }],
};

// Catálogo controlado para exercitar a fronteira. A consulta da RD-07 substitui esta função.
const found: SearchCatalog = async filters => ({
  status: "ok", revision, filters, results: [tera], coverage: { code: "complete", unverifiedVersions: 0 },
});

test("mesmos filtros por texto e formulário, com resposta rastreável", async () => {
  const expected: Filters = { transmission: "automatic", maxPriceCents: 13000000, priorities: ["luggage_space"] };
  const byText = await evaluate(text("Automático até R$ 130 mil e porta-malas grande"), mockInterpreter, found);
  const byForm = await evaluate(manual(expected), async () => assert.fail(), found);
  assert.deepEqual(byText, byForm);
  assert.deepEqual(response.parse(byText).body, await found(expected));
  assert.deepEqual(await mockInterpreter("Viajo com crianças"), { status: "interpreted", filters: {} });
});

test("perguntas e falhas antes do catálogo", async () => {
  const cases = [
    ["Até R$ 1.500 por mês", 200, "monthly_budget"],
    ["Preciso que seja manual e automático", 200, "conflicting_requirements"],
    ["Preciso de pelo menos 400 L de porta-malas", 200, "unsupported_requirement"],
    ["Simular limite", 429, "rate_limited"],
    ["Simular indisponibilidade", 503, "ai_unavailable"],
  ] as const;
  let calls = 0;
  for (const [query, http, code] of cases) {
    const actual = response.parse(await evaluate(text(query), mockInterpreter, async filters => {
      calls++;
      return found(filters);
    }));
    assert.equal(actual.http, http);
    const body = actual.body;
    assert.equal(body.status === "clarification" ? body.question.code : body.status === "error" && body.code, code);
  }
  assert.equal(calls, 0);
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
      async filters => { calls++; return found(filters); });
    assert.deepEqual(response.parse(actual), { http: 400, body: { status: "error", code: "invalid_request" } });
  }
  assert.equal(calls, 0);
  filters.parse({ maxPriceCents: 2147483647, minSeats: 1, minPayloadKg: 0, requiresIsofix: false,
    priorities: ["urban_size", "lower_price", "cargo_capacity"] });
});

test("resultados confirmados, lacunas e zero comprovado usam respostas distintas", async () => {
  for (const coverage of [{ code: "no_eligible", unverifiedVersions: 0 }, { code: "insufficient_coverage", unverifiedVersions: 2 }] as const) {
    const actual = await evaluate(manual({ minPayloadKg: 800 }), mockInterpreter, async filters => ({
      status: "empty", revision, filters, results: [], coverage,
    }));
    assert.equal(actual.http, 200);
    assert.ok("coverage" in actual.body);
    assert.deepEqual(actual.body.coverage, coverage);
  }
  const partial = { ...await found({}), coverage: { code: "partial_coverage", unverifiedVersions: 1 } };
  response.parse({ http: 200, body: partial });
  assert.equal(response.safeParse({ http: 200, body: { ...partial, results: [] } }).success, false);
  const outage = await evaluate(manual({}), mockInterpreter, async () => { throw new Error(); });
  assert.deepEqual(response.parse(outage), { http: 503, body: { status: "error", code: "catalog_unavailable" } });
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
