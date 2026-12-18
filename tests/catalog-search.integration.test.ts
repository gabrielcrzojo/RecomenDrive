import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { test, type TestContext } from "node:test";
import { Pool } from "pg";
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { parseBatch } from "../src/server/catalog/contract.ts";
import { importCatalog } from "../src/server/catalog/repository.ts";
import { catalogSearch } from "../src/server/catalog/search.ts";
import { evaluate } from "../src/recommendations/evaluate.ts";
import { mockInterpreter } from "../src/recommendations/mock.ts";

async function database(t: TestContext) {
  const url = new URL(process.env.TEST_DATABASE_URL!);
  const admin = new Pool({ connectionString: url.href });
  const name = 'rd_search_' + randomUUID().replaceAll('-', '');
  let created = false;
  url.pathname = '/' + name;
  const pool = new Pool({ connectionString: url.href });
  t.after(async () => {
    try {
      await pool.end();
      if (created) await admin.query(`DROP DATABASE "${name}"`);
    } finally {
      await admin.end();
    }
  });
  assert.match((await admin.query("SHOW server_version_num")).rows[0].server_version_num, /^17\d{4}$/);
  await admin.query(`CREATE DATABASE "${name}"`);
  created = true;
  const db = drizzle(pool);
  await migrate(db, { migrationsFolder: "drizzle" });
  return { db, search: catalogSearch(db) };
}

async function batch(path: string) {
  return parseBatch(path, JSON.parse(await readFile(path, "utf8")));
}

test("amostra RD-04: modos, ranking global, fonte do porta-malas e cobertura", async t => {
  const { db, search } = await database(t);
  const revision = "rd-04-amostra-br-2";
  const path = "data/curadoria/amostra-br-2026-2027.json";
  await importCatalog(db, path, revision, await batch(path), false);
  const filters = { transmission: "automatic", maxPriceCents: 13_000_000, priorities: ["luggage_space"] };
  const call = (request: object) => evaluate(Buffer.from(JSON.stringify(request)), mockInterpreter, search);
  const manual = await call({ mode: "manual", filters });
  assert.deepEqual(manual, await call({ mode: "text", query: "Automático até R$ 130 mil e porta-malas grande" }));
  assert.equal(manual.body.status, "ok");
  if (manual.body.status !== "ok") throw new Error(JSON.stringify(manual));
  assert.equal(manual.body.revision, revision);
  assert.deepEqual(manual.body.results.map(r => r.versionId), ["vw-tera-g1-2026-170-tsi-a6-comfort",
    "byd-dolphin-mini-g1-2027-gl-30-08-kwh", "byd-dolphin-mini-g1-2027-gs-38-88-kwh"]);
  const reason = manual.body.results[0].reasons.find(r => r.code === "priority_match")!;
  assert.match(reason.text, /350 L/);
  assert.match(reason.source.url, /Ficha-Tecnica-VW-Tera-1.0-170-TSI-AT\.pdf/);
  assert.equal((await search({ priorities: ["cargo_capacity"] })).results[0].versionId, "fiat-strada-g2-2027-13-m5-endurance-cabine-plus");
  assert.deepEqual((await search({ minPayloadKg: 800 })).coverage, { code: "insufficient_coverage", unverifiedVersions: 2 });
  assert.deepEqual((await search({ minPayloadKg: 800, transmission: "manual" })).coverage, { code: "no_eligible", unverifiedVersions: 0 });
  assert.deepEqual((await search({ minPayloadKg: 0 })).coverage, { code: "partial_coverage", unverifiedVersions: 2 });
  const withoutAutomatic = await search({ bodyType: "suv", excludedTransmissions: ["automatic"] });
  assert.ok(withoutAutomatic.results.length > 0);
  for (const result of withoutAutomatic.results) {
    assert.ok(result.reasons.some(reason => reason.code === "requirement_met" && /^Tipo de câmbio: (manual|automated)\.$/.test(reason.text)));
  }
  const bodyBudgets = [
    { bodyType: "hatchback", maxPriceCents: 12_000_000, transmission: "manual" },
    { bodyType: "suv", maxPriceCents: 13_000_000, transmission: "automatic" },
  ] as const;
  const [hatch, suv] = ["vw-polo-g6-2026-mpi-m5-track", "vw-tera-g1-2026-170-tsi-a6-comfort"];
  const distinctGearboxes = await search({ bodyBudgets: [...bodyBudgets], requiresIsofix: true });
  assert.deepEqual(distinctGearboxes.results.map(result => result.versionId), [hatch, suv]);
  assert.ok(distinctGearboxes.results.every(result => result.reasons.some(reason =>
    reason.code === "requirement_met" && reason.text.startsWith("Tipo de câmbio:"))));
  const withGlobal = await search({ bodyBudgets: [...bodyBudgets], transmission: "automatic" });
  assert.deepEqual(withGlobal.results.map(result => result.versionId), [suv]);
  assert.deepEqual(await call({
    mode: "manual", filters: { bodyBudgets, transmission: "cvt", excludedTransmissions: ["automatic"] },
  }), { http: 400, body: { status: "error", code: "invalid_request" } });
  const conflicting = await call({ mode: "manual", filters: { transmission: "cvt", excludedTransmissions: ["automatic"] } });
  assert.deepEqual(conflicting, { http: 400, body: { status: "error", code: "invalid_request" } });
});

test("catálogo sintético: revisão incompleta, teto inclusivo e publicação durante a busca", async t => {
  const { db, search } = await database(t);
  const path = "data/fixtures/catalogo-sintetico.json";
  const original = await batch(path);
  await importCatalog(db, path, "incompleta", original, false);
  assert.deepEqual((await search({})).coverage, { code: "insufficient_coverage", unverifiedVersions: 2 });

  const { versions, evidence, models, sources } = original.records;
  const automatic = versions.find(v => v.transmission === "CVT")!;
  const manual = versions.find(v => v !== automatic)!;
  const template = evidence.find(e => e.field === "make")!;
  const list = evidence.find(e => e.field === "price" && e.versionId === automatic.id)!;
  const over = { ...automatic, id: "acima", trim: "Acima" };
  const unknown = { ...automatic, id: "desconhecido", trim: "Desconhecido" };
  const completed = [manual, automatic, over, unknown];
  const facts = completed.flatMap(v => Object.entries({
    make: models[0].make, model: models[0].name, model_year: v.modelYear, generation: v.generation, engine: v.engine,
    trim: v.trim, transmission: v.transmission, transmission_type: v === manual ? "manual" : "cvt",
    propulsion: "combustion", availability: "available", energy_carrier: "flex", body_style: "hatchback", seats: 5,
  }).filter(([field]) => v !== unknown || field !== "transmission_type").map(([field, value]) => ({ ...template, field, id: evidence.find(e => e.field === field && e.versionId === v.id)?.id ?? `${v.id}-${field.replaceAll("_","-")}`,
    versionId: v.id, rawValue: String(value), normalizedValue: value })));
  const publish = (revision: string, content: object) => importCatalog(db, path, revision, parseBatch(path, { schemaVersion: 1, ...content }), false);
  const selectedIsofix = evidence.find(fact => fact.versionId === automatic.id && fact.field === "isofix" && fact.selected)!;
  const isofix = [
    { ...selectedIsofix, rawValue: "não disponível", valueState: "absent", normalizedValue: null },
    { ...template, id: "isofix-presente", field: "isofix", versionId: over.id, rawValue: "de série", valueState: "known", normalizedValue: true },
  ];
  await publish("completa", { versions: completed, evidence: [...facts, ...isofix,
    { ...list, amountCents: 13_000_000 }, { ...list, id: "preco-acima", versionId: over.id, amountCents: 13_000_001 }] });
  const filters = { transmission: "automatic", maxPriceCents: 13_000_000 } as const;
  assert.deepEqual((await search({ ...filters, bodyType: "pickup" })).coverage, { code: "no_eligible", unverifiedVersions: 0 });
  assert.deepEqual((await search({ requiresIsofix: true, transmission: "manual" })).coverage, { code: "insufficient_coverage", unverifiedVersions: 1 });
  const withoutIsofix = await search({ transmission: "automatic", excludeIsofix: true });
  assert.deepEqual(withoutIsofix.results.map(result => result.versionId), [automatic.id]);
  assert.deepEqual(withoutIsofix.coverage, { code: "partial_coverage", unverifiedVersions: 1 });
  assert.ok(withoutIsofix.results[0].reasons.some(reason => reason.text === "ISOFIX: ausente." && reason.source.id === selectedIsofix.sourceId));
  const scoped = await search({
    bodyBudgets: [{ bodyType: "hatchback", maxPriceCents: 13_000_000 }, { bodyType: "suv", maxPriceCents: 20_000_000 }],
    transmission: "automatic",
  });
  assert.deepEqual(scoped.results.map(result => result.versionId), [automatic.id]);
  assert.deepEqual(scoped.coverage, { code: "partial_coverage", unverifiedVersions: 1 });
  assert.ok(scoped.results[0].reasons.some(reason => reason.code === "requirement_met" &&
    reason.text.includes("Teto para esta carroceria: 13000000") && reason.source.id === list.sourceId));
  const withoutCvt = await search({ transmission: "automatic", excludedTransmissions: ["cvt"] });
  assert.deepEqual(withoutCvt.coverage, { code: "insufficient_coverage", unverifiedVersions: 1 });
  const source = sources.find(s => s.id === list.sourceId)!;
  const execute = db.execute.bind(db);
  t.mock.method(db, "execute", async (...args: Parameters<typeof execute>) => {
    const result = await execute(...args);
    await publish("nova", { sources: [{ ...source, id: "fonte-nova", url: "https://192.0.2.1/ficha" }],
      evidence: [{ ...list, selected: false }, { ...list, id: "preco-novo", sourceId: "fonte-nova", amountCents: 12_000_000 }, { ...facts.find(e => e.versionId === automatic.id && e.field === "seats"), rawValue: "4", normalizedValue: 4 }] });
    return result;
  }, { times: 1 });
  const before = await search({ ...filters, minSeats: 5 });
  assert.equal(before.revision, "completa");
  assert.deepEqual(before.results.map(r => r.versionId), [automatic.id]);
  assert.equal(before.coverage.unverifiedVersions, 1);
  assert.equal(before.results[0].price.amountCents, 13_000_000);
  assert.deepEqual(before.results[0].price.source, { id: source.id, url: source.url });
  assert.ok(before.results[0].reasons.some(r => r.text === "Lugares: 5."));
  const response = await evaluate(Buffer.from(JSON.stringify({ mode: "manual", filters })), mockInterpreter, search);
  assert.equal(response.http, 200);
  const after = response.body;
  assert.ok(after.status === "ok");
  assert.ok(after.results[0].reasons.some(reason => reason.source.url === "https://192.0.2.1/ficha"));
  assert.equal(after.revision, "nova");
  assert.equal(after.results[0].price.amountCents, 12_000_000);
  assert.equal(after.results[0].price.source.url, "https://192.0.2.1/ficha");
  assert.equal((await search({ ...filters, minSeats: 5 })).results.length, 0);
});

test("falha da conexão de leitura retorna catalog_unavailable", async () => {
  const pool = new Pool({ connectionString: "postgresql://localhost:1/test", connectionTimeoutMillis: 500 });
  try {
    const answer = await evaluate(Buffer.from('{"mode":"manual","filters":{}}'), mockInterpreter, catalogSearch(drizzle(pool)));
    assert.deepEqual(answer, { http: 503, body: { status: "error", code: "catalog_unavailable" } });
  } finally { await pool.end(); }
});
