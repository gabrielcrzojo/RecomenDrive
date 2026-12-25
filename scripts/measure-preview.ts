import assert from "node:assert/strict";
import { readFile, writeFile } from "node:fs/promises";
import { setTimeout as wait } from "node:timers/promises";
import { isDeepStrictEqual } from "node:util";
import { chromium, type Page } from "@playwright/test";
import { endpoint, response, type RecommendationResponse } from "../src/recommendations/contract.ts";
import { versionResponse, versionsEndpoint } from "../src/versions/contract.ts";
import { dolphinMini, showroomPath } from "../src/server/catalog/showroom-manifest.ts";
import { interpretByRules } from "../src/server/interpretation-rules.ts";

const { RD16_PREVIEW_ORIGIN: origin, RD16_REVISION: revision = "", RD16_RESULTS: output, RD16_SHA: sha } = process.env;
assert.ok(origin && /^https:\/\/[a-z0-9-]+\.vercel\.app$/.test(origin), "Informe a origem HTTPS do deploy de Preview.");
assert.ok(revision && output, "Defina RD16_REVISION e RD16_RESULTS.");
assert.ok(sha && /^[a-f0-9]{40}$/.test(sha), "Informe o SHA completo do deploy em RD16_SHA.");

type Case = { id: string; text: string };
async function load(name: string): Promise<Case[]> {
  return JSON.parse(await readFile(new URL(`../docs/public/rd-10/${name}.json`, import.meta.url), "utf8"));
}
const corpus = await load("corpus");
const extra = [...await load("fora-rd10"), ...await load("tetos-combinados")];
function findCase(id: string) {
  const item = [...corpus, ...extra].find(row => row.id === id);
  assert.ok(item, id);
  return item;
}
const series = [...corpus, ...["EXT-02", "EXT-04", "EXT-06", "EXT-08", "UNI-01", "UNI-06"].map(findCase)];
assert.equal(new Set(series.map(row => row.id)).size, 30);
const firstAfterIdle = findCase("RD10-02");
const controlCase = findCase("EXT-04");

async function measure(page: Page, { id, text }: Case) {
  const expectedRoute = interpretByRules(text) ? "rules" : "groq";
  const sample = await page.evaluate(async ({ endpoint, text }) => {
    const data = JSON.stringify({ mode: "text", query: text });
    const signal = AbortSignal.timeout(10_000);
    const startedAt = new Date().toISOString();
    const started = performance.now();
    let http: number | null = null;
    let requestId: string | null = null;
    try {
      const result = await fetch(endpoint, {
        method: "POST", headers: { "Content-Type": "application/json" }, body: data, redirect: "error", signal,
      });
      http = result.status;
      requestId = result.headers.get("x-vercel-id");
      const raw = await result.text();
      return { startedAt, ms: Math.ceil(performance.now() - started), http, requestId, raw, failure: null };
    } catch {
      return {
        startedAt, ms: Math.ceil(performance.now() - started), http, requestId,
        failure: signal.aborted ? "timeout" : "network",
      };
    }
  }, { endpoint, text });
  const { startedAt, ms, http, requestId } = sample;
  let body: RecommendationResponse["body"] | undefined;
  let failure: string | null = sample.failure;
  if (sample.raw !== undefined) {
    try {
      body = response.parse({ http, body: JSON.parse(sample.raw) }).body;
      if (body.status === "error") failure = body.code;
      if ("revision" in body && body.revision !== revision) failure = "revision_changed";
    } catch {
      failure = "invalid_response";
    }
  }
  return {
    id, startedAt, ms, http, requestId,
    expectedRoute, status: body?.status ?? null, failure, revision: body && "revision" in body ? body.revision : null,
  };
}

async function checkCatalog(page: Page) {
  const params = new URLSearchParams({ revision, versionId: dolphinMini.versionId });
  const result = await page.evaluate(async url => {
    const response = await fetch(url, { redirect: "error", signal: AbortSignal.timeout(10_000) });
    return { http: response.status, body: await response.json() };
  }, `${versionsEndpoint}?${params}`);
  const { body } = versionResponse.parse(result);
  assert.equal(body.status, "ok");
  assert.equal(body.revision, revision);
  assert.equal(body.versions[0].versionId, dolphinMini.versionId);
  const { media } = body.versions[0];
  assert.ok(media?.showroom);
  assert.ok(media.showroom.url.endsWith(showroomPath(dolphinMini.glb)));
  assert.ok(media.images.some(image => image.url.endsWith(showroomPath(dolphinMini.cover))));
}

async function submit(page: Page, name: string) {
  const pending = page.waitForResponse(r => r.url() === origin + endpoint);
  await page.getByRole("button", { name }).click();
  const result = await pending;
  const { body } = response.parse({ http: result.status(), body: await result.json() });
  assert.equal(body.status, "ok");
  return {
    requestId: result.headers()["x-vercel-id"] ?? null, revision: body.revision, filters: body.filters,
    results: body.results.map(({ versionId, price }) => ({ versionId, cents: price.amountCents })),
  };
}

async function verifyControls(page: Page) {
  await page.getByLabel("Que carro você procura?").fill(controlCase.text);
  const text = await submit(page, "Buscar por descrição");
  const manual = await submit(page, "Buscar com estes filtros");
  await page.getByRole("button", { name: "Recolher filtros" }).click();
  await page.route(origin + endpoint, async route => {
    await wait(4_000);
    await route.fulfill({ status: 503, json: { status: "error", code: "ai_unavailable" } });
  }, { times: 1 });
  const started = performance.now();
  await page.getByRole("button", { name: "Buscar por descrição" }).click();
  await page.getByRole("status").filter({ hasText: "Continue pela busca manual" }).waitFor();
  const button = page.getByRole("button", { name: "Buscar com estes filtros" });
  await button.waitFor();
  const fallbackMs = Math.ceil(performance.now() - started);
  const recovered = await submit(page, "Buscar com estes filtros");
  const matches = [manual, recovered].every(row => row.revision === revision && text.revision === revision
    && isDeepStrictEqual(row.results, text.results) && isDeepStrictEqual(row.filters, text.filters));
  return { id: controlCase.id, text, manual, recovered, matches, simulatedDelayMs: 4_000, fallbackMs };
}

const browser = await chromium.launch();
try {
  const page = await browser.newPage({ storageState: process.env.RD16_STORAGE_STATE, viewport: { width: 320, height: 740 } });
  await page.goto(origin);
  assert.equal(new URL(page.url()).origin, origin);
  await page.getByLabel("Que carro você procura?").waitFor();
  await checkCatalog(page);
  const report = {
    origin, sha, revision, startedAt: new Date().toISOString(),
    series: [] as Awaited<ReturnType<typeof measure>>[],
    p95: null as null | { position: number; ms: number; withinTarget: boolean },
    idle: null as null | { intervalMs: number; observation: Awaited<ReturnType<typeof measure>> },
    pair: [] as Awaited<ReturnType<typeof measure>>[],
    controls: null as null | Awaited<ReturnType<typeof verifyControls>>,
  };
  const save = (flag = "w") => writeFile(output, JSON.stringify(report, null, 2) + "\n", { flag });
  await save("wx");
  for (const row of series) {
    const previous = report.series.at(-1);
    // O intervalo fica fora da duração da busca e evita consumir a mesma janela global.
    if (previous) await wait(previous.expectedRoute === "groq" ? 61_000 : 1_000);
    report.series.push(await measure(page, row));
    await save();
  }
  const times = report.series.map(row => row.ms).sort((a, b) => a - b);
  const position = Math.ceil(0.95 * times.length);
  report.p95 = { position, ms: times[position - 1], withinTarget: times[position - 1] <= 3_000 };
  const idleStart = performance.now();
  await save();
  await wait(300_000);
  report.idle = { intervalMs: Math.round(performance.now() - idleStart), observation: await measure(page, firstAfterIdle) };
  await save();
  report.pair = await Promise.all([firstAfterIdle, controlCase].map(row => measure(page, row)));
  await save();
  await wait(61_000);
  report.controls = await verifyControls(page);
  await save();
  if (report.series.some(row => row.failure) || report.idle.observation.failure || report.pair.some(row => row.failure)
    || !report.p95.withinTarget || !report.controls.matches || report.controls.fallbackMs > 5_000) process.exitCode = 1;
} finally {
  await browser.close();
}
