import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { test, type TestContext } from "node:test";
import { Pool } from "pg";
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { parseBatch, type CatalogRecords } from "../src/server/catalog/contract.ts";
import { exportCatalog, importCatalog } from "../src/server/catalog/repository.ts";
import { catalogSearch } from "../src/server/catalog/search.ts";
import { readVehicles } from "../src/server/catalog/vehicles.ts";
import { interpretByRules } from "../src/server/interpretation-rules.ts";
import { catalogVersionDetails } from "../src/server/catalog/versions.ts";
import { dolphinMini, dolphinMiniGl, showroomBatch, showroomPath } from "../src/server/catalog/showroom-manifest.ts";
import type { Filters } from "../src/recommendations/contract.ts";
import { evaluate } from "../src/recommendations/evaluate.ts";
import { mockInterpreter } from "../src/recommendations/mock.ts";
import { markerFields } from "../src/versions/contract.ts";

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

const sedanAutomatic = "chevrolet-onix-plus-g2-2026-10t-a6-turbo-at";

test("RD-14: publica e retira vínculos 3D apenas na ficha e na revisão correspondentes", async t => {
  const { db } = await database(t);
  const previousEnvironment = {
    VERCEL_ENV: process.env.VERCEL_ENV,
    RD14_BLOB_ORIGIN: process.env.RD14_BLOB_ORIGIN,
    RD19_PRODUCTION_BLOB_ORIGIN: process.env.RD19_PRODUCTION_BLOB_ORIGIN,
  };
  t.after(() => {
    for (const [key, value] of Object.entries(previousEnvironment)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  });
  const origin = "https://rd14test.public.blob.vercel-storage.com";
  process.env.VERCEL_ENV = "preview";
  process.env.RD14_BLOB_ORIGIN = origin;
  for (const [file, revision] of [
    ["data/curadoria/amostra-br-2026-2027.json", "rd-04-amostra-br-2"],
    ["data/curadoria/ampliacao-rd-11.json", "rd-11-br-1"],
  ]) await importCatalog(db, file, revision, await batch(file), false);

  const file = "showroom-rd14.json";
  const lot = showroomBatch(origin);
  const [cover, model] = lot.media;
  const gl = "byd-dolphin-mini-g1-2027-gl-30-08-kwh";
  const { versionId } = dolphinMini;
  const read = async (revision: string, versionIds: string[] = [versionId]) => {
    const response = await catalogVersionDetails(db, { revision, versionIds });
    assert.equal(response.status, "ok");
    return response.versions;
  };
  const publish = (revision: string, media: CatalogRecords["media"], dryRun = false) =>
    importCatalog(db, file, revision, parseBatch(file, { ...lot, media }), dryRun);

  await publish("rd-14-sem-aceite", [cover, { ...model, url: model.url.replace(dolphinMini.glb.sha256, "a".repeat(64)) }]);
  assert.equal((await read("rd-14-sem-aceite"))[0].media?.showroom, undefined);
  assert.equal((await read("rd-14-sem-aceite"))[0].media?.images[0].url, cover.url);
  assert.equal((await publish("rd-14-preview-1", lot.media, true)).status, "valid");
  assert.equal((await exportCatalog(db))?.revision.id, "rd-14-sem-aceite");
  assert.equal((await publish("rd-14-preview-1", lot.media)).status, "published");
  const current = await exportCatalog(db);
  await publish("rd-14-preview-1", lot.media);
  assert.deepEqual(await exportCatalog(db), current);
  assert.deepEqual(current?.media, lot.media);
  assert.equal((await read("rd-14-preview-1"))[0].media?.showroom?.url, origin + showroomPath(dolphinMini.glb));
  assert.equal((await read("rd-14-preview-1", [gl]))[0].media, undefined);
  assert.ok((await read("rd-14-preview-1", [versionId, gl])).every(v => !v.media));
  process.env.VERCEL_ENV = "production";
  delete process.env.RD19_PRODUCTION_BLOB_ORIGIN;
  assert.equal((await read("rd-14-preview-1"))[0].media, undefined);
  process.env.RD19_PRODUCTION_BLOB_ORIGIN = "https://other.public.blob.vercel-storage.com";
  assert.equal((await read("rd-14-preview-1"))[0].media, undefined);
  process.env.RD19_PRODUCTION_BLOB_ORIGIN = origin;
  assert.equal((await read("rd-14-preview-1"))[0].media?.showroom?.url, model.url);
  assert.equal((await read("rd-14-preview-1", [gl]))[0].media, undefined);
  process.env.VERCEL_ENV = "development";
  assert.equal((await read("rd-14-preview-1"))[0].media, undefined);
  process.env.VERCEL_ENV = "preview";
  delete process.env.RD14_BLOB_ORIGIN;
  assert.equal((await read("rd-14-preview-1"))[0].media, undefined);
  process.env.RD14_BLOB_ORIGIN = origin;

  await publish("rd-14-retirada-1", [{ ...model, active: false }]);
  assert.equal((await read("rd-14-retirada-1"))[0].media?.showroom, undefined);
  assert.equal((await read("rd-14-retirada-1"))[0].media?.images[0].url, cover.url);
  assert.deepEqual(await exportCatalog(db, "rd-14-preview-1"), current);

  const photoUrl = "https://example.test/fallback.jpg";
  await publish("rd-14-fotos", [
    { ...cover, id: "capa-alternativa", url: photoUrl },
    { ...cover, id: "foto-repetida", kind: "photo", url: "https://EXAMPLE.test/fallback.jpg" },
    { ...cover, id: "foto-seguinte", kind: "photo", url: "https://example.test/outra.jpg" },
  ]);
  assert.deepEqual((await read("rd-14-fotos"))[0].media?.images.map(image => [image.kind, image.url]), [
    ["cover", cover.url], ["cover", photoUrl], ["photo", "https://example.test/outra.jpg"],
  ]);

  // G3D-02: GL and GS derive from the same licensed original, but remain distinct.
  const glLot = showroomBatch(origin, dolphinMiniGl);
  const [glCover, glModel] = glLot.media;
  const both = [...lot.media, ...glLot.media];
  assert.equal((await publish("g3d-02-coexistencia", both, true)).status, "valid");
  assert.equal((await exportCatalog(db))?.revision.id, "rd-14-fotos");
  assert.equal((await publish("g3d-02-coexistencia", both)).status, "published");
  const readBothDetails = async (revision: string) =>
    Promise.all([versionId, gl].map(async id => (await read(revision, [id]))[0]));
  const bothVersions = await readBothDetails("g3d-02-coexistencia");
  // Comparison intentionally excludes all media, including both approved variants.
  assert.ok((await read("g3d-02-coexistencia", [versionId, gl])).every(v => !v.media));
  assert.equal(bothVersions[0].media?.showroom?.url, model.url);
  assert.deepEqual(bothVersions[0].media?.showroom?.credits, dolphinMini.credits);
  assert.equal(bothVersions[1].media?.showroom?.url, glModel.url);
  assert.deepEqual(bothVersions[1].media?.showroom?.credits, dolphinMiniGl.credits);
  const dualExport = await exportCatalog(db);
  assert.equal((await publish("g3d-02-coexistencia", both)).status, "unchanged");
  assert.deepEqual(await exportCatalog(db), dualExport);

  const glWithdrawn = [{ ...glModel, active: false }];
  assert.equal((await publish("g3d-02-retirada-gl", glWithdrawn, true)).status, "valid");
  assert.equal((await publish("g3d-02-retirada-gl", glWithdrawn)).status, "published");
  const after = await readBothDetails("g3d-02-retirada-gl");
  assert.deepEqual(after[0].media, bothVersions[0].media);
  assert.equal(after[1].media?.showroom, undefined);
  assert.equal(after[1].media?.images[0].url, glCover.url);
  assert.deepEqual(after[1].media?.images[0].credits, dolphinMiniGl.credits);
  assert.deepEqual(await exportCatalog(db, "g3d-02-coexistencia"), dualExport);
  assert.equal((await publish("g3d-02-retorno-gl", [glModel])).status, "published");
  assert.deepEqual((await readBothDetails("g3d-02-retorno-gl")).map(v => v.media),
    bothVersions.map(v => v.media));
});

const rd11Cases: Array<{ name: string; filters: Filters; ids: string[] }> = [
  { name: "hatch", filters: { bodyType: "hatchback", transmission: "manual", maxPriceCents: 10_000_000, minSeats: 5 },
    ids: ["fiat-mobi-g1-2026-10-m5-like", "fiat-argo-g1-2026-10-m5-drive", "hyundai-hb20-g2-2027-10-m5-comfort"] },
  { name: "SUV", filters: { bodyType: "suv", transmission: "automatic", maxPriceCents: 13_000_000 },
    ids: ["vw-t-cross-g1-2027-200-tsi-a8-sense", "vw-tera-g1-2026-170-tsi-a6-comfort"] },
  { name: "sedã", filters: { bodyType: "sedan", maxPriceCents: 12_500_000, minSeats: 5 },
    ids: ["chevrolet-onix-plus-g2-2026-10-m6-mt", sedanAutomatic] },
  { name: "elétrico", filters: { powertrain: "battery_electric", transmission: "automatic", maxPriceCents: 12_000_000 },
    ids: ["byd-dolphin-mini-g1-2027-gl-30-08-kwh", "byd-dolphin-mini-g1-2027-gs-38-88-kwh"] },
  { name: "picape", filters: { bodyType: "pickup", transmission: "manual", minPayloadKg: 700, maxPriceCents: 12_000_000 },
    ids: ["fiat-strada-g2-2027-13-m5-endurance-cabine-plus"] },
  { name: "teto exato", filters: { bodyType: "sedan", transmission: "automatic", minSeats: 5, maxPriceCents: 12_119_000 },
    ids: [sedanAutomatic] },
  { name: "um centavo abaixo", filters: { bodyType: "sedan", transmission: "automatic", minSeats: 5, maxPriceCents: 12_118_999 },
    ids: [] },
  { name: "vazio", filters: { bodyType: "sedan", transmission: "cvt" }, ids: [] },
];

test("RD-11: ampliação isolada, preços nacionais e buscas manuais", async t => {
  const { db, search } = await database(t);
  const baseline = "rd-04-amostra-br-2";
  const baselineFile = "data/curadoria/amostra-br-2026-2027.json";
  await importCatalog(db, baselineFile, baseline, await batch(baselineFile), false);
  const original = await exportCatalog(db, baseline);
  assert.ok(original);

  const revision = "rd-11-br-1";
  const path = "data/curadoria/ampliacao-rd-11.json";
  const expansion = await batch(path);
  assert.deepEqual(await importCatalog(db, path, revision, expansion, true),
    { status: "valid", revision, publishedRevision: baseline });
  assert.deepEqual(await exportCatalog(db), original);
  assert.equal(await exportCatalog(db, revision), null);
  assert.deepEqual(await importCatalog(db, path, revision, expansion, false),
    { status: "published", revision, publishedRevision: revision });
  const published = await exportCatalog(db);
  assert.ok(published);
  assert.equal(published.revision.parentId, baseline);
  const active = published.versions.filter(version => version.active);
  assert.equal(new Set(active.map(version => version.modelId)).size, 12);
  assert.equal(active.length, 16);
  const national = published.evidence.filter(item => item.field === "price" && item.priceType === "list"
    && item.region === "BR" && item.selected && item.reviewStatus === "verified");
  assert.equal(national.length, active.length);
  for (const version of active) {
    const prices = national.filter(item => item.versionId === version.id);
    assert.equal(prices.length, 1, version.id);
    assert.ok(prices[0].referenceDate && Number.isInteger(prices[0].amountCents), version.id);
    assert.ok(published.sources.some(source => source.id === prices[0].sourceId), version.id);
  }

  assert.deepEqual(await importCatalog(db, path, revision, expansion, false),
    { status: "unchanged", revision, publishedRevision: revision });
  const divergent = parseBatch(path, { schemaVersion: 1, ...expansion.records,
    models: expansion.records.models.slice(1) });
  await assert.rejects(importCatalog(db, path, revision, divergent, false), /revisão incompatível/);
  assert.deepEqual(await exportCatalog(db), published);
  assert.deepEqual(await exportCatalog(db, baseline), original);

  const snapshot = await readVehicles(db);
  const named = catalogSearch(db, snapshot);
  for (const [query, ids] of [
    ["Volkswagen Polo", ["vw-polo-g6-2026-mpi-m5-track"]],
    ["VW Polo manual até R$ 100 mil", ["vw-polo-g6-2026-mpi-m5-track"]],
    ["Polo até R$ 90 mil", []],
    ["Polo automático", []],
    ["Polo sem manual", []],
    ["BYD Dolphin Mini", rd11Cases[3].ids],
    ["Dolphin Mini GS", [dolphinMini.versionId]],
    ["Onix Plus", rd11Cases[2].ids],
    ["Chevrolet Onix Plus Turbo AT", [sedanAutomatic]],
    ["Onix", ["chevrolet-onix-g2-2026-10-m6-mt"]],
  ] as const) {
    const text = await evaluate(Buffer.from(JSON.stringify({ mode: "text", query })), async input => {
      const answer = interpretByRules(input, snapshot.vehicles);
      assert.ok(answer, input);
      return answer;
    }, named);
    assert.ok(text.body.status === "ok" || text.body.status === "empty", query);
    assert.equal(text.body.revision, revision);
    assert.deepEqual(text.body.results.map(row => row.versionId), ids, query);
    assert.deepEqual(text.body, await search(text.body.filters));
    for (const result of text.body.results) {
      assert.equal(result.price.amountCents, national.find(item => item.versionId === result.versionId)!.amountCents);
      assert.ok(result.reasons.some(reason => reason.text.startsWith("Modelo: ") && reason.source.url));
    }
  }
  for (const vehicle of ["PoloX", "Polo%_", "Polo' OR 1=1 --", "Volkswagen", "Onix Plus Inexistente"]) {
    const answer = await search({ vehicle });
    assert.equal(answer.status, "empty", vehicle);
    assert.deepEqual(answer.results, []);
    assert.deepEqual(answer.emptyReason, { code: "vehicle_not_found" });
  }
  const polo = await search({ vehicle: "Volkswagen Polo" });
  const limitedPolo = await search({ vehicle: "Polo", maxPriceCents: 9_000_000 });
  assert.ok(limitedPolo.status === "empty");
  assert.deepEqual(limitedPolo.emptyReason, { code: "above_budget", minimumPrice: polo.results[0].price });
  assert.equal(limitedPolo.revision, polo.revision);
  assert.deepEqual(limitedPolo.results, []);
  const withOtherFilter = await search({ vehicle: "Polo", maxPriceCents: 9_000_000, transmission: "automatic" });
  assert.ok(withOtherFilter.status === "empty");
  assert.equal(withOtherFilter.emptyReason, undefined);
  const onixManual = await search({ vehicle: "Onix Plus", transmission: "manual" });
  const onixAutomatic = await search({ vehicle: "Onix Plus", transmission: "automatic", maxPriceCents: 9_000_000 });
  assert.ok(onixAutomatic.status === "empty");
  assert.deepEqual(onixAutomatic.emptyReason, { code: "above_budget", minimumPrice: (await search({
    vehicle: "Onix Plus", transmission: "automatic",
  })).results[0].price });
  assert.notEqual(onixAutomatic.emptyReason?.minimumPrice.amountCents, onixManual.results[0].price.amountCents);
  const insufficient = await search({ vehicle: "Dolphin Mini", maxPriceCents: 12_000_000, minPayloadKg: 500 });
  assert.ok(insufficient.status === "empty");
  assert.equal(insufficient.coverage.code, "insufficient_coverage");
  assert.equal(insufficient.emptyReason, undefined);
  const ambiguous = await catalogSearch(db, { ...snapshot, vehicles: [
    ...snapshot.vehicles, { make: "Outra", model: "Polo", trim: "Teste", modelId: "outra-polo", versionId: "outra-polo-teste" },
  ] })({ vehicle: "Polo" });
  assert.ok(ambiguous.status === "empty");
  assert.equal(ambiguous.emptyReason?.code, "ambiguous_vehicle");
  const fields = new Set<string>(markerFields);
  for (const { name, filters, ids } of rd11Cases) {
    const response = await evaluate(Buffer.from(JSON.stringify({ mode: "manual", filters })), mockInterpreter, search);
    assert.equal(response.http, 200, name);
    assert.equal(response.body.status, ids.length ? "ok" : "empty", name);
    assert.ok(response.body.status === "ok" || response.body.status === "empty", name);
    assert.equal(response.body.revision, revision, name);
    assert.deepEqual(response.body.results.map(result => result.versionId), ids, name);
    assert.deepEqual(response.body.coverage, { code: ids.length ? "complete" : "no_eligible", unverifiedVersions: 0 }, name);
    for (const result of response.body.results) {
      const price = national.find(item => item.versionId === result.versionId)!;
      assert.deepEqual(result.price, { amountCents: price.amountCents, referenceDate: price.referenceDate, region: "BR",
        source: { id: price.sourceId, url: published.sources.find(source => source.id === price.sourceId)!.url } }, name);
    }
    if (!ids.length) continue;
    const details = await catalogVersionDetails(db, { revision, versionIds: [...ids].reverse() });
    assert.equal(details.status, "ok", name);
    assert.deepEqual(details.versions.map(version => version.versionId), [...ids].reverse(), name);
    assert.deepEqual(details.versions.map(version => version.price), response.body.results.map(result => result.price).reverse(), name);
    for (const version of details.versions) {
      assert.equal(version.priceLocation, national.find(item => item.versionId === version.versionId)?.location, name);
      const selected: CatalogRecords["evidence"] = published.evidence.filter(item =>
        item.versionId === version.versionId && item.selected && item.reviewStatus === "verified" && fields.has(item.field));
      assert.deepEqual(new Set(version.markers.map(marker => marker.id)), new Set(selected.map(item => item.id)), name);
      for (const marker of version.markers) {
        const evidence = selected.find(item => item.id === marker.id);
        assert.ok(evidence);
        assert.deepEqual([marker.value, marker.state, marker.unit, marker.condition, marker.method, marker.fuel, marker.cycle, marker.protocol],
          [evidence.normalizedValue, evidence.valueState, evidence.normalizedUnit, evidence.condition, evidence.methodology,
            evidence.fuel, evidence.cycle, evidence.protocol]);
        const source: CatalogRecords["sources"][number] | undefined = published.sources.find(item => item.id === evidence.sourceId);
        assert.ok(source);
        assert.deepEqual(marker.source, { id: source.id, url: source.url, title: source.title, publisher: source.publisher });
        assert.equal(marker.location, evidence.location);
      }
    }
  }
});

test("fichas: lotes completos, publicação consistente e isolamento de versão inativa", async t => {
  const { db, search } = await database(t);
  const path = "data/curadoria/amostra-br-2026-2027.json";
  const sample = await batch(path);
  const versionId = "vw-polo-g6-2026-mpi-m5-track";
  const profile = { revision: "rd-04-amostra-br-2", versionIds: [versionId] };
  await assert.rejects(catalogVersionDetails(db, profile), /sem revisão publicada/);
  await importCatalog(db, path, profile.revision, sample, false);

  const previous = await search({ bodyType: "hatchback", transmission: "manual" });
  assert.equal(previous.revision, profile.revision);
  assert.deepEqual(await catalogVersionDetails(db, { ...profile, versionIds: [versionId, "sem-registro"] }),
    { status: "version_not_found" });

  const polo = sample.records.versions.find(version => version.id === versionId)!;
  const updated = parseBatch(path, { schemaVersion: 1, versions: [{ ...polo, active: false }] });
  const execute = db.execute.bind(db);
  const replacement = "polo-fora-de-linha";
  const spy = t.mock.method(db, "execute", async (...args: Parameters<typeof execute>) => {
    const result = await execute(...args);
    await importCatalog(db, path, replacement, updated, false);
    return result;
  }, { times: 1 });
  const before = await catalogVersionDetails(db, profile);
  assert.equal(spy.mock.callCount(), 1);
  assert.equal(before.status, "ok");
  assert.deepEqual(before.versions[0].price, previous.results[0].price);
  assert.deepEqual(await catalogVersionDetails(db, profile), { status: "revision_changed" });
  assert.deepEqual(await catalogVersionDetails(db, { ...profile, revision: replacement }), { status: "version_not_found" });
});

test("preço de tabela BR sem valor preserva o preço nacional legado", async t => {
  const { db, search } = await database(t);
  const path = "data/curadoria/amostra-br-2026-2027.json";
  const original = await batch(path);
  const versionId = "vw-polo-g6-2026-mpi-m5-track";
  const legacy = original.records.evidence.find(item => item.versionId === versionId
    && item.field === "price" && item.priceType === "list" && item.selected);
  assert.ok(legacy?.amountCents);
  assert.equal(legacy.region, null);
  await importCatalog(db, path, "preco-legado", original, false);

  const filters = { bodyType: "hatchback", transmission: "manual", maxPriceCents: legacy.amountCents } as const;
  const before = await search(filters);
  assert.deepEqual(before.results.map(result => result.versionId), [versionId]);
  const explicit = parseBatch(path, { schemaVersion: 1, evidence: [{
    ...legacy, id: "polo-lista-br-sem-valor", region: "BR", valueState: "not_applicable",
    amountCents: null, rawValue: "Não aplicável", rawUnit: null,
  }] });
  const revision = "preco-br-sem-valor";
  await importCatalog(db, path, revision, explicit, false);

  assert.deepEqual(await search(filters), { ...before, revision });
  const details = await catalogVersionDetails(db, { revision, versionIds: [versionId] });
  assert.equal(details.status, "ok");
  assert.deepEqual(details.versions[0].price, before.results[0].price);
  assert.deepEqual((await search({ ...filters, maxPriceCents: legacy.amountCents - 1 })).coverage,
    { code: "no_eligible", unverifiedVersions: 0 });
});

test("versão com oferta como único preço fica fora da busca", async t => {
  const { db, search } = await database(t);
  const path = "data/curadoria/amostra-br-2026-2027.json";
  const { records } = await batch(path);
  const versionId = "vw-polo-g6-2026-mpi-m5-track";
  const offer = records.evidence.find(item => item.versionId === versionId
    && item.field === "price" && item.priceType === "offer" && item.selected);
  assert.ok(offer?.amountCents);
  const offerOnly = parseBatch(path, { schemaVersion: 1, ...records, evidence: [
    ...records.evidence.filter(item => item.versionId !== versionId || item.field !== "price"),
    { ...offer, region: "BR" },
  ] });
  await importCatalog(db, path, "so-oferta", offerOnly, false);
  assert.deepEqual(await catalogVersionDetails(db, { revision: "so-oferta", versionIds: [versionId] }),
    { status: "version_not_found" });

  const filters = { bodyType: "hatchback", transmission: "manual" } as const;
  for (const criteria of [filters, { ...filters, maxPriceCents: offer.amountCents }]) {
    const response = await search(criteria);
    assert.equal(response.status, "empty");
    assert.deepEqual(response.results, []);
    assert.deepEqual(response.coverage, { code: "insufficient_coverage", unverifiedVersions: 1 });
  }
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
  const previousSnapshot = await readVehicles(db);
  const execute = db.execute.bind(db);
  t.mock.method(db, "execute", async (...args: Parameters<typeof execute>) => {
    const result = await execute(...args);
    await publish("nova", { sources: [{ ...source, id: "fonte-nova", url: "https://192.0.2.1/ficha" }],
      evidence: [{ ...list, selected: false }, { ...list, id: "preco-novo", sourceId: "fonte-nova", amountCents: 12_000_000 }, { ...facts.find(e => e.versionId === automatic.id && e.field === "seats"), rawValue: "4", normalizedValue: 4 }] });
    return result;
  }, { times: 1 });
  const before = await search({ ...filters, minSeats: 5, vehicle: models[0].name });
  assert.equal(before.revision, "completa");
  assert.deepEqual(before.results.map(r => r.versionId), [automatic.id]);
  assert.equal(before.coverage.unverifiedVersions, 1);
  assert.equal(before.results[0].price.amountCents, 13_000_000);
  assert.deepEqual(before.results[0].price.source, { id: source.id, url: source.url });
  assert.ok(before.results[0].reasons.some(r => r.text === "Lugares: 5."));
  const previousPrice = await catalogSearch(db, previousSnapshot)({
    vehicle: `${models[0].name} ${automatic.trim}`, transmission: "automatic", minSeats: 5, maxPriceCents: 12_999_999,
  });
  assert.ok(previousPrice.status === "empty");
  assert.deepEqual(previousPrice.emptyReason, { code: "above_budget", minimumPrice: before.results[0].price });
  const uncertainPrice = await catalogSearch(db, previousSnapshot)({
    vehicle: models[0].name, transmission: "automatic", maxPriceCents: 12_999_999,
  });
  assert.ok(uncertainPrice.status === "empty");
  assert.equal(uncertainPrice.coverage.code, "insufficient_coverage");
  assert.equal(uncertainPrice.emptyReason, undefined);
  const response = await evaluate(Buffer.from(JSON.stringify({ mode: "manual", filters })), mockInterpreter, search);
  assert.equal(response.http, 200);
  const after = response.body;
  assert.ok(after.status === "ok");
  assert.ok(after.results[0].reasons.some(reason => reason.source.url === "https://192.0.2.1/ficha"));
  assert.equal(after.revision, "nova");
  assert.equal(after.results[0].price.amountCents, 12_000_000);
  assert.equal(after.results[0].price.source.url, "https://192.0.2.1/ficha");
  assert.equal((await search({ ...filters, minSeats: 5 })).results.length, 0);

  const explicit = { ...list, id: "tabela-nacional-explicita", region: "br", amountCents: 12_900_000 };
  const regional = { ...list, id: "tabela-sp", region: "SP", amountCents: 11_000_000 };
  const offer = { ...list, id: "oferta-nacional", priceType: "offer", region: "BR", amountCents: 10_000_000 };
  await publish("tabela-nacional", { evidence: [explicit, regional, offer] });
  const national = await search({ ...filters, maxPriceCents: explicit.amountCents });
  assert.deepEqual(national.results.map(result => result.versionId), [automatic.id]);
  assert.equal(national.results[0].price.amountCents, explicit.amountCents);
  assert.deepEqual((await search({ ...filters, maxPriceCents: explicit.amountCents - 1 })).results, []);
});

test("falha da conexão de leitura retorna catalog_unavailable", async () => {
  const pool = new Pool({ connectionString: "postgresql://localhost:1/test", connectionTimeoutMillis: 500 });
  try {
    const answer = await evaluate(Buffer.from('{"mode":"manual","filters":{}}'), mockInterpreter, catalogSearch(drizzle(pool)));
    assert.deepEqual(answer, { http: 503, body: { status: "error", code: "catalog_unavailable" } });
  } finally { await pool.end(); }
});
