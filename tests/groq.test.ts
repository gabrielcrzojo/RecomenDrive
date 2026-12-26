import assert from "node:assert/strict";
import { test } from "node:test";
import { evaluate } from "../src/recommendations/evaluate.ts";
import { parseGroqCompletion, providerFields, responseFormat } from "../src/server/groq/output.ts";

const nullable = Object.fromEntries(Object.keys(providerFields).map(key => [key, null]));
const output = { filters: { ...nullable, maxPriceCents: 0, requiresIsofix: false }, questionCode: null };
const wrap = (content: string, finish_reason = "stop", refusal: string | null = null) => ({
  choices: [{ finish_reason, message: { content, refusal } }],
});

test("schema exige cada filtro e o intérprete preserva zero e false", () => {
  const schema = responseFormat.json_schema.schema;
  assert.equal(schema.additionalProperties, false);
  assert.deepEqual(schema.required, ["filters", "questionCode"]);
  const nested = schema.properties?.filters;
  assert.ok(nested && typeof nested === "object");
  assert.equal(nested.additionalProperties, false);
  assert.deepEqual(nested.required?.toSorted(), Object.keys(nullable).toSorted());
  assert.deepEqual(parseGroqCompletion(wrap(JSON.stringify(output))), {
    status: "interpreted", filters: { maxPriceCents: 0, requiresIsofix: false },
  });
});

test("resposta canônica preserva o orçamento, câmbio e prioridade do pedido", () => {
  const expected = { maxPriceCents: 13_000_000, transmission: "automatic", priorities: ["luggage_space"] };
  const content = JSON.stringify({ filters: { ...nullable, ...expected }, questionCode: null });
  assert.deepEqual(parseGroqCompletion(wrap(content)), { status: "interpreted", filters: expected });
});

test("saída sem critério útil pede esclarecimento e a Groq não pode declarar um modelo", () => {
  for (const fields of [nullable, { ...nullable, requiresIsofix: false, priorities: [] }]) {
    const answer = parseGroqCompletion(wrap(JSON.stringify({ filters: fields, questionCode: null })));
    assert.ok(answer.status === "clarification");
    assert.equal(answer.question.code, "unrecognized_query");
  }
  assert.deepEqual(parseGroqCompletion(wrap(JSON.stringify({
    filters: { ...nullable, vehicle: "Volkswagen Polo" }, questionCode: null,
  }))), { status: "error", code: "ai_unavailable" });
});

test("orçamento mensal produz pergunta em português", () => {
  assert.deepEqual(parseGroqCompletion(wrap(JSON.stringify({ filters: { ...nullable, minSeats: 5 }, questionCode: "monthly_budget" }))), {
    status: "clarification", filters: { minSeats: 5 }, question: { code: "monthly_budget", text: "Qual é o preço total máximo do veículo?" },
  });
});

test("recusa, truncamento e conteúdo inválido retornam 503 antes da consulta", async t => {
  const body = new TextEncoder().encode(JSON.stringify({ mode: "text", query: "Quero um automático" }));
  const search = t.mock.fn(async () => { throw new Error("Consulta inesperada"); });
  for (const value of [
    {}, { choices: [{ finish_reason: "stop", message: {} }] }, wrap("{"), wrap(JSON.stringify(output), "length"), wrap(JSON.stringify(output), "stop", "recusa"),
    ...[{ ...nullable, transmission: "outro" }, {}, { ...nullable, versionId: "id" },
      { ...nullable, priorities: ["lower_price", "lower_price"] }].map(filters => wrap(JSON.stringify({ ...output, filters }))),
  ]) {
    const answer = await evaluate(body, async () => parseGroqCompletion(value), search);
    assert.deepEqual(answer, { http: 503, body: { status: "error", code: "ai_unavailable" } });
  }
  assert.equal(search.mock.callCount(), 0);
});


test("a Groq preserva exclusões e transforma incompatibilidades comprovadas em esclarecimento", () => {
  const fields = { ...nullable, bodyType: "suv", excludedTransmissions: ["cvt"], excludedPowertrains: ["plug_in_hybrid"] };
  const result = parseGroqCompletion(wrap(JSON.stringify({ filters: fields, questionCode: null })));
  assert.deepEqual(result, { status: "interpreted", filters: {
    bodyType: "suv", excludedTransmissions: ["cvt"], excludedPowertrains: ["plug_in_hybrid"],
  } });
  const conflict = parseGroqCompletion(wrap(JSON.stringify({
    filters: { ...fields, transmission: "cvt" }, questionCode: null,
  })));
  assert.ok(conflict.status === "clarification");
  assert.equal(conflict.question.code, "conflicting_requirements");
  assert.deepEqual(conflict.filters, { bodyType: "suv", excludedPowertrains: ["plug_in_hybrid"] });
  const bodyBudgets = [
    { bodyType: "hatchback", maxPriceCents: 12_000_000, transmission: "manual" },
    { bodyType: "suv", maxPriceCents: 14_000_000, transmission: "automatic" },
  ];
  const globalConflict = parseGroqCompletion(wrap(JSON.stringify({
    filters: { ...nullable, bodyBudgets, transmission: "cvt", excludedTransmissions: ["cvt"] }, questionCode: null,
  })));
  assert.ok(globalConflict.status === "clarification");
  assert.deepEqual(globalConflict.filters, { bodyBudgets });
});

test("saída da Groq preserva o câmbio da alternativa e omite o valor nulo", () => {
  const alternatives = [
    { bodyType: "hatchback", maxPriceCents: 9_900_000, transmission: "manual" },
    { bodyType: "suv", maxPriceCents: 14_000_000, transmission: null },
  ];
  const result = parseGroqCompletion(wrap(JSON.stringify({
    filters: { ...nullable, bodyBudgets: alternatives, minSeats: 5 }, questionCode: null,
  })));
  assert.deepEqual(result, {
    status: "interpreted",
    filters: {
      bodyBudgets: [alternatives[0], { bodyType: "suv", maxPriceCents: 14_000_000 }],
      minSeats: 5,
    },
  });
});
