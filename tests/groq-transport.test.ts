import assert from "node:assert/strict";
import { test } from "node:test";
import { filters } from "../src/recommendations/contract.ts";
import { evaluate } from "../src/recommendations/evaluate.ts";
import { createGroqInterpreter } from "../src/server/groq/interpreter.ts";
import { responseFormat } from "../src/server/groq/output.ts";

const config = () => ({ enabled: true, key: "chave-ficticia" });
const query = "Automático até R$ 130 mil e porta-malas grande";
const expected = { maxPriceCents: 13_000_000, transmission: "automatic", priorities: ["luggage_space"] };
const empty = Object.fromEntries(Object.keys(filters.shape).map(key => [key, null]));
const limited = { status: "error", code: "rate_limited" };
const unavailable = { status: "error", code: "ai_unavailable" };

test("envia apenas o pedido e o contrato e registra metadados", async t => {
  const log = t.mock.method(console, "info", () => {});
  const transport = t.mock.fn<typeof fetch>(async (url, init) => {
    assert.equal(url, "https://api.groq.com/openai/v1/chat/completions");
    assert.equal(init?.headers && new Headers(init.headers).get("authorization"), "Bearer chave-ficticia");
    const body = JSON.parse(String(init?.body));
    assert.equal(body.model, "openai/gpt-oss-20b");
    assert.equal(body.stream, false);
    assert.equal(body.max_completion_tokens, 450);
    assert.deepEqual(body.response_format, responseFormat);
    assert.equal(body.messages.length, 2);
    assert.equal(body.messages[0].role, "system");
    assert.deepEqual(body.messages[1], { role: "user", content: JSON.stringify({ pedido: query }) });
    const content = JSON.stringify({ filters: { ...empty, ...expected }, questionCode: null });
    return Response.json({ choices: [{ finish_reason: "stop", message: { content } }], system_fingerprint: "fp_123" });
  });
  assert.deepEqual(await createGroqInterpreter(config, transport)(query), { status: "interpreted", filters: expected });
  assert.equal(transport.mock.callCount(), 1);
  const [event] = log.mock.calls[0].arguments;
  assert.deepEqual(event, { event: "groq.interpretation", status: "interpreted", model: "openai/gpt-oss-20b",
    providerStatus: 200, revision: "fp_123", durationMs: event.durationMs });
  assert.ok(Number.isFinite(event.durationMs));
});

test("chave, flag, modo e entrada inválida preservam a cota", async t => {
  const transport = t.mock.fn<typeof fetch>(async () => { throw new Error(); });
  for (const settings of [{ enabled: true }, { enabled: false, key: "chave" }]) {
    assert.deepEqual(await createGroqInterpreter(() => settings, transport)(query), unavailable);
  }
  const settings = t.mock.fn(config);
  const interpret = createGroqInterpreter(settings, transport);
  const body = new TextEncoder().encode('{"mode":"manual","filters":{}}');
  const result = await evaluate(body, interpret, async () => ({
    status: "empty", revision: "teste", filters: {}, results: [], coverage: { code: "no_eligible", unverifiedVersions: 0 },
  }));
  assert.equal(result.http, 200);
  assert.equal(settings.mock.callCount(), 0);
  assert.deepEqual(await interpret("x".repeat(501)), unavailable);
  assert.equal(transport.mock.callCount(), 0);
});

test("429 do provedor é recuperável e não provoca outra tentativa", async t => {
  const log = t.mock.method(console, "info", () => {});
  const transport = t.mock.fn<typeof fetch>(async () => new Response(null, {
    status: 429, headers: { "x-ratelimit-remaining-requests": "42", "x-ratelimit-remaining-tokens": "0" },
  }));
  const interpret = createGroqInterpreter(config, transport);
  assert.deepEqual(await interpret(query), limited);
  assert.equal(transport.mock.callCount(), 1);
  assert.equal(log.mock.calls[0].arguments[0].providerStatus, 429);
  assert.deepEqual(log.mock.calls[0].arguments[0].remaining, { requestsToday: 42, tokensThisMinute: 0 });
});

test("cancela a única tentativa aos quatro segundos", async t => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  let aborted = false;
  const transport = t.mock.fn<typeof fetch>(async (_url, init) => new Promise((_resolve, reject) => {
    init?.signal?.addEventListener("abort", () => { aborted = true; reject(new Error("timeout")); });
  }));
  const pending = createGroqInterpreter(config, transport)(query);
  t.mock.timers.tick(3999);
  assert.equal(aborted, false);
  t.mock.timers.tick(1);
  assert.deepEqual(await pending, unavailable);
  assert.ok(aborted);
  assert.equal(transport.mock.callCount(), 1);
});

test("indisponibilidade, falha de rede e JSON malformado geram erro sanitizado", async t => {
  const log = t.mock.method(console, "info", () => {});
  for (const fail of [
    async () => new Response("informação privada", { status: 503 }),
    async () => { throw new Error("informação privada"); },
    async () => new Response("informação privada"),
  ]) {
    const transport = t.mock.fn(fail);
    assert.deepEqual(await createGroqInterpreter(config, transport)(query), unavailable);
    assert.equal(transport.mock.callCount(), 1);
  }
  const events = JSON.stringify(log.mock.calls.map(call => call.arguments));
  for (const value of [query, config().key, "informação privada"]) assert.ok(!events.includes(value));
});

test("HTTP 400 registra a falha de validação sem expor a geração rejeitada ou repetir o pedido", async t => {
  const log = t.mock.method(console, "info", () => {});
  const transport = t.mock.fn<typeof fetch>(async () => Response.json({
    error: { code: "json_validate_failed", failed_generation: "dados privados", message: query },
  }, { status: 400 }));
  const interpret = createGroqInterpreter(config, transport);
  assert.deepEqual(await interpret(query), unavailable);
  assert.equal(transport.mock.callCount(), 1);
  const [event] = log.mock.calls[0].arguments;
  assert.deepEqual(event, {
    event: "groq.interpretation", status: "ai_unavailable", model: "openai/gpt-oss-20b",
    providerStatus: 400, providerErrorCode: "json_validate_failed", revision: undefined, durationMs: event.durationMs,
  });
});
