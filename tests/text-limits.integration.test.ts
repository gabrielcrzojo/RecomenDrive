import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { once } from "node:events";
import { createConnection, createServer } from "node:net";
import { test } from "node:test";
import { setTimeout as wait } from "node:timers/promises";
import { Pool } from "pg";
import { endpoint, response } from "../src/recommendations/contract.ts";
import { setupCatalog } from "./browser-support/database.ts";
import { startApp } from "./next-server.ts";

const marker = "RD18-sintetico-privado";
const key = "chave-ficticia-rd18";
const secret = "segredo-ficticio-rd18-para-teste-de-limite";
const client = "192.0.2.10";
const body = JSON.stringify({ mode: "text", query: "Viajo com crianças" });
const padded = body + " ".repeat(4096 - Buffer.byteLength(body));
const manual = JSON.stringify({ mode: "manual", filters: { maxPriceCents: 9669000 } });

test("RD-18: duas instâncias compartilham os tetos e preservam a busca manual", async t => {
  const url = new URL(process.env.TEST_DATABASE_URL!);
  const name = "rd_e2e_" + randomUUID().replaceAll("-", "");
  const cleanup = await setupCatalog(name, false);
  url.pathname = "/" + name;
  const db = new Pool({ connectionString: url.href });
  t.after(async () => {
    await db.end();
    await cleanup();
  });
  const env = {
    NODE_OPTIONS: "--import=./tests/browser-support/groq.ts",
    VERCEL: "1", AI_ENABLED: "true", AI_INTERPRETER: "groq", GROQ_API_KEY: key,
    AI_LIMIT_SECRET: secret, GROQ_MODEL: "openai/gpt-oss-20b",
  };
  const [first, second, hybrid, disabled, local] = await Promise.all([
    startApp(t, url.href, env),
    startApp(t, url.href, env),
    startApp(t, url.href, { ...env, AI_INTERPRETER: "hybrid" }),
    startApp(t, url.href, { ...env, AI_ENABLED: "false" }),
    startApp(t, url.href, { ...env, AI_INTERPRETER: "hybrid", GROQ_API_KEY: "" }),
  ]);

  async function post(origin: string, data: string, ip = client) {
    const result = await fetch(origin + endpoint, {
      method: "POST", body: data, headers: { "Content-Type": "application/json", "x-real-ip": ip },
      signal: AbortSignal.timeout(6_000),
    });
    const raw = await result.text();
    for (const value of [key, secret, marker, ip]) assert.ok(!raw.includes(value));
    assert.equal(result.headers.get("cache-control"), "no-store");
    return response.parse({ http: result.status, body: JSON.parse(raw) });
  }
  async function recover(origin: string) {
    const result = await post(origin, manual);
    assert.equal(result.body.status, "ok");
    assert.equal(result.body.revision, "rd-04-amostra-br-2");
    assert.deepEqual(result.body.results.map(row => row.versionId), ["vw-polo-g6-2026-mpi-m5-track"]);
  }
  const limited = { http: 429, body: { status: "error", code: "rate_limited" } };
  const unavailable = { http: 503, body: { status: "error", code: "ai_unavailable" } };
  const invalid = { http: 400, body: { status: "error", code: "invalid_request" } };
  const attempts = async () => (await db.query("SELECT count(*)::int AS n FROM demo_limits.attempts")).rows[0].n;

  await db.query("UPDATE demo_limits.policy SET per_client = 2, per_minute = 3, per_day = 4");
  await t.test("RD-19: admite a primeira busca com handshake acima de 750 ms", async scenario => {
    const proxy = createServer(incoming => {
      const timer = setTimeout(() => {
        const upstream = createConnection({ host: url.hostname, port: Number(url.port || 5432) });
        incoming.on("close", () => upstream.destroy());
        upstream.on("error", () => incoming.destroy());
        incoming.pipe(upstream).pipe(incoming);
      }, 900);
      incoming.on("close", () => clearTimeout(timer));
      incoming.on("error", () => incoming.destroy());
    });
    proxy.listen(0, "127.0.0.1");
    await once(proxy, "listening");
    scenario.after(() => { proxy.close(); });
    const address = proxy.address();
    assert.ok(address && typeof address === "object");
    const slow = new URL(url);
    slow.host = `127.0.0.1:${address.port}`;
    const app = await startApp(scenario, slow.href, { ...env, AI_INTERPRETER: "hybrid", GROQ_API_KEY: "" });
    const result = await post(app.origin, body, "192.0.2.35");
    assert.equal(result.http, 200);
    assert.equal(result.body.status, "clarification");
    assert.equal(await attempts(), 0);
  });
  assert.deepEqual(await post(disabled.origin, body), unavailable);
  const polo = JSON.stringify({ mode: "text", query: "Volkswagen Polo" });
  assert.deepEqual(await post(disabled.origin, polo), unavailable);
  await recover(disabled.origin);
  assert.deepEqual(await post(first.origin, body, "invalido"), unavailable);
  await recover(first.origin);
  assert.deepEqual(await post(first.origin, padded + " "), invalid);
  assert.deepEqual(await post(first.origin, '{"mode":"text","query":""}'), invalid);
  // Evita iniciar a sequência de um cliente na virada do minuto.
  const remainingMs = 60_000 - Date.now() % 60_000;
  if (remainingMs < 4_000) await wait(remainingMs + 100);
  assert.equal((await post(first.origin, padded)).http, 200);
  assert.equal((await post(second.origin, body)).http, 200);
  assert.deepEqual(await post(hybrid.origin, body), limited);
  await recover(hybrid.origin);
  assert.equal(await attempts(), 2);

  const race = await Promise.all([first, second].map(app => post(app.origin, body, "192.0.2.11")));
  assert.deepEqual(race.map(result => result.http).sort(), [200, 429]);
  await recover(race[0].http === 429 ? first.origin : second.origin);
  assert.equal(await attempts(), 3);
  assert.deepEqual(await post(first.origin, body, "192.0.2.12"), limited);
  await recover(first.origin);
  assert.equal((await post(hybrid.origin, body, "192.0.2.13")).http, 200);
  for (const [app, ip] of [[hybrid, "192.0.2.20"], [local, "192.0.2.21"], [first, "192.0.2.22"]] as const) {
    const nominal = await post(app.origin, polo, ip);
    assert.ok(nominal.body.status === "ok");
    assert.deepEqual(nominal.body.results.map(row => row.versionId), ["vw-polo-g6-2026-mpi-m5-track"]);
    const reduced = await post(app.origin, JSON.stringify({ mode: "text", query: "Polo até R$ 90 mil" }), ip);
    assert.ok(reduced.body.status === "empty");
    assert.equal(reduced.body.coverage.code, "no_eligible");
    assert.deepEqual(reduced.body.emptyReason, { code: "above_budget", minimumPrice: nominal.body.results[0].price });
    assert.deepEqual(await post(app.origin, polo, ip), limited);
    await recover(app.origin);
  }
  for (const [index, query] of ["Polo manual até R$ 90 mil e até R$ 100 mil", "Polo e não quero Polo",
    "Polo e ISOFIX, mas só se for manual e automático", "Prefiro Polo"].entries()) {
    const answer = await post(first.origin, JSON.stringify({ mode: "text", query }), `192.0.2.${30 + index}`);
    assert.equal(answer.body.status, "clarification", query);
  }
  assert.equal(await attempts(), 3);

  // Envelhece as reservas no banco descartável para exercitar as duas janelas sem esperar 24 h.
  await db.query("UPDATE demo_limits.attempts SET reserved_at = clock_timestamp() - interval '61 seconds'");
  assert.deepEqual(await post(first.origin, '{"mode":"text","query":"Simular limite"}', "192.0.2.14"), limited);
  await recover(first.origin);
  assert.equal(await attempts(), 4);
  assert.deepEqual(await post(second.origin, body, "192.0.2.15"), limited);
  await recover(second.origin);
  await db.query("UPDATE demo_limits.attempts SET reserved_at = clock_timestamp() - interval '25 hours'");
  assert.equal((await post(second.origin, body, "192.0.2.16")).http, 200);
  assert.equal(await attempts(), 1);

  const privateBody = JSON.stringify({ mode: "text", query: marker });
  assert.deepEqual(await post(first.origin, privateBody, "192.0.2.17"), unavailable);
  await recover(first.origin);
  const lock = await db.connect();
  try {
    await lock.query("BEGIN");
    await lock.query("SELECT * FROM demo_limits.policy FOR UPDATE");
    const started = performance.now();
    assert.deepEqual(await post(second.origin, privateBody, "192.0.2.18"), unavailable);
    assert.ok(performance.now() - started < 2_000);
    await recover(second.origin);
  } finally {
    await lock.query("ROLLBACK");
    lock.release();
  }
  await db.query("DELETE FROM demo_limits.policy");
  assert.deepEqual(await post(first.origin, privateBody), unavailable);
  await recover(first.origin);
  const logs = [first, second, hybrid, disabled, local].map(app => app.logs()).join("\n");
  assert.ok(!local.logs().includes("groq.interpretation"));
  assert.ok(!hybrid.logs().includes("groq.interpretation"));
  for (const value of [marker, key, secret, client, "Viajo com crianças", url.href]) assert.ok(!logs.includes(value));
  assert.match(logs, /providerStatus: 429/);
  assert.equal(logs.match(/providerStatus: 503/g)?.length, 1);
  assert.equal(logs.match(/providerStatus: 200/g)?.length, 4);
});
