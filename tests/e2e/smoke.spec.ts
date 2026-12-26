import { expect, test, type Locator, type Page } from "@playwright/test";
import { readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { endpoint } from "../../src/recommendations/contract";
import { versionErrors, versionResponse, versionsEndpoint } from "../../src/versions/contract";
import { dolphinMini } from "../../src/server/catalog/showroom-manifest";

const phrase = "Automático até R$ 130 mil e porta-malas grande";

async function tabTo(page: Page, target: Locator) {
  for (let i = 0; i < 60; i++) {
    await page.keyboard.press("Tab");
    if (await target.evaluate(el => el === document.activeElement)) {
      await expect(target).toHaveCSS("outline-style", "solid");
      return;
    }
  }
  throw new Error("Controle inacessível por Tab");
}

async function fits(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
}

function triangleGlb() {
  const positions = Buffer.alloc(36);
  [-1, -1, 0, 1, -1, 0, 0, 1, 0].forEach((value, i) => positions.writeFloatLE(value, i * 4));
  const gltf = JSON.stringify({
    asset: { version: "2.0" }, scene: 0, scenes: [{ nodes: [0] }], nodes: [{ mesh: 0 }],
    meshes: [{ primitives: [{ attributes: { POSITION: 0 } }] }],
    buffers: [{ byteLength: positions.length, uri: `data:application/octet-stream;base64,${positions.toString("base64")}` }],
    bufferViews: [{ buffer: 0, byteLength: positions.length, target: 34962 }],
    accessors: [{ bufferView: 0, componentType: 5126, count: 3, type: "VEC3", min: [-1, -1, 0], max: [1, 1, 0] }],
  });
  const json = gltf.padEnd(Math.ceil(gltf.length / 4) * 4, " ");
  const header = Buffer.alloc(20);
  [0x46546c67, 2, header.length + json.length, json.length, 0x4e4f534a].forEach((value, i) => header.writeUInt32LE(value, i * 4));
  return Buffer.concat([header, Buffer.from(json)]);
}

test.describe("showroom da RD-14 com mídia interceptada", () => {
  test.use({ baseURL: "http://127.0.0.1:3102" });

  test("abre 3D por Enter, recupera falhas e descarta a carga ao trocar de ficha", async ({ page, browser }) => {
    const modelUrl = "https://media.example.test/dolphin-mini-gs.glb";
    const posterUrl = "https://media.example.test/dolphin-mini-gs.jpg";
    const photoUrl = "https://media.example.test/foto-alternativa.svg";
    let usePhoto = false;
    const requests: string[] = [];
    page.on("request", request => {
      if (/\.glb(?:$|\?)/.test(request.url())) requests.push(request.url());
    });
    const responses: { status: number; mime?: string }[] = [];
    page.on("response", response => {
      if (response.url() === modelUrl) responses.push({ status: response.status(), mime: response.headers()["content-type"] });
    });
    const pending = Promise.withResolvers<void>();
    const localGlb = process.env.RD14_LOCAL_GLB;
    const draco = process.env.RD14_LOCAL_DRACO_DIR;
    const evidence = process.env.RD14_EVIDENCE_DIR;
    const goodGlb = localGlb ? await readFile(localGlb) : triangleGlb();
    let wasmRequests = 0;
    if (draco) await page.route("https://www.gstatic.com/draco/**", async route => {
      const path = new URL(route.request().url()).pathname.match(/\/1\.5\.7\/(draco_decoder\.wasm|draco_wasm_wrapper\.js|draco_decoder\.js)$/)?.[1];
      if (!path || (path === "draco_decoder.wasm" && ++wasmRequests === 1)) return route.abort();
      await route.fulfill({ path: join(draco, path), headers: { "Access-Control-Allow-Origin": "*" } });
    });
    await page.route(posterUrl, async route => {
      const poster = process.env.RD14_LOCAL_POSTER;
      if (poster && !usePhoto) await route.fulfill({ path: poster, contentType: "image/jpeg" });
      else await route.fulfill({ status: 404 });
    });
    await page.route(photoUrl, route => route.fulfill({ contentType: "image/svg+xml",
      body: '<svg xmlns="http://www.w3.org/2000/svg" width="64" height="40"><rect width="64" height="40" fill="grey"/></svg>' }));
    let transfer = 0;
    await page.route(modelUrl, async route => {
      transfer++;
      const headers = { "Access-Control-Allow-Origin": "*", "Cache-Control": "no-store" };
      if (transfer === 1) await route.abort("blockedbyclient");
      else if (transfer === 2 && !(localGlb && draco)) {
        await route.fulfill({ body: "GLB inválido", contentType: "model/gltf-binary", headers });
      }
      else if (transfer === 3) {
        await pending.promise;
        await route.abort().catch(() => {});
      } else await route.fulfill({ body: goodGlb, contentType: "model/gltf-binary", headers });
    });
    await page.route(`**${versionsEndpoint}?*`, async route => {
      const ids = new URL(route.request().url()).searchParams.getAll("versionId");
      if (ids.length !== 1 || ids[0] !== dolphinMini.versionId) return route.continue();
      const response = await route.fetch();
      const body = await response.json();
      body.versions[0].media = {
      images: [{ url: posterUrl, kind: "cover", credits: dolphinMini.credits }, ...(usePhoto ? [{ url: photoUrl, kind: "photo" }] : [])],
        showroom: { url: modelUrl, credits: dolphinMini.credits, ...(localGlb && { decoder: "draco" }) },
      };
      await route.fulfill({ response, json: body });
    });

    const search = async () => {
      await page.goto("/");
      await page.getByRole("button", { name: "Abrir busca manual" }).click();
      await page.getByLabel("Teto de preço (R$)").fill("120.000,00");
      await page.getByRole("combobox", { name: "Câmbio", exact: true }).selectOption("automatic");
      await page.getByRole("combobox", { name: "Propulsão", exact: true }).selectOption("battery_electric");
      await page.getByRole("button", { name: "Buscar com estes filtros" }).click();
      await expect(page.getByRole("article")).toHaveCount(2);
    };
    await search();
    const gs = page.getByRole("button", { name: /Ver ficha de BYD Dolphin Mini GS/ });
    const gl = page.getByRole("button", { name: /Ver ficha de BYD Dolphin Mini GL/ });
    const sourceUrl = (await page.getByRole("article").filter({ has: gs })
      .getByRole("link", { name: "Consultar fonte do preço" }).getAttribute("href"))!;
    const dialog = page.getByRole("dialog");
    const close = dialog.getByRole("button", { name: "Fechar", exact: true });
    for (const trim of ["GL", "GS"]) await page.getByRole("checkbox", { name: new RegExp(`Selecionar BYD Dolphin Mini ${trim}`) }).check();
    await page.getByRole("button", { name: "Comparar", exact: true }).click();
    await expect(dialog.getByRole("heading", { name: "Identificação e preço" })).toBeVisible();
    await expect(dialog.getByRole("button", { name: "Ver em 3D" })).toHaveCount(0);
    await close.click();
    await gs.click();
    const open = dialog.getByRole("button", { name: "Ver em 3D" });
    const retry = dialog.getByRole("button", { name: "Tentar 3D novamente" });
    await open.scrollIntoViewIfNeeded();
    await open.focus();
    await expect(open).toBeFocused();
    await expect(dialog.getByRole("link", { name: "CC BY 4.0" })).toBeVisible();
    if (!process.env.RD14_LOCAL_POSTER) await expect(dialog.getByText(/Imagem indisponível · BYD Dolphin Mini GS/)).toBeVisible();
    const before = requests.slice();
    expect(before).toEqual([]);
    await expect(dialog.locator("model-viewer")).toHaveCount(0);
    if (evidence) await dialog.locator(".version-media").screenshot({ path: join(evidence, "rd14-poster-320.png") });

    const blocked = page.waitForEvent("requestfailed", { predicate: request => request.url() === modelUrl });
    await page.keyboard.press("Enter");
    await expect(retry).toBeFocused();
    expect((await blocked).failure()?.errorText).toMatch(/^net::ERR_BLOCKED_BY_CLIENT(?:\.Inspector)?$/);
    expect(requests).toEqual([modelUrl]);
    const source = dialog.getByRole("link", { name: /^Consultar fonte do preço de BYD Dolphin Mini GS/ });
    await expect(source).toHaveAttribute("href", sourceUrl);
    await page.context().route(sourceUrl.split("#")[0], route => route.fulfill({ body: "Fonte de teste", contentType: "text/plain" }));
    await tabTo(page, source);
    const sourcePopup = page.waitForEvent("popup");
    await page.keyboard.press("Enter");
    const sourcePage = await sourcePopup;
    await expect(sourcePage).toHaveURL(sourceUrl);
    await sourcePage.close();
    await expect(source).toBeFocused();
    await tabTo(page, retry);
    await page.keyboard.press("Enter");
    await expect(retry).toBeVisible();
    if (localGlb && draco) expect(wasmRequests).toBe(1);
    await expect(dialog.locator("model-viewer")).toHaveCount(0);
    const delayed = page.waitForRequest(modelUrl);
    await retry.click();
    await delayed;
    const cancelled = page.waitForEvent("requestfailed", { predicate: request => request.url() === modelUrl });
    try {
      await close.click();
      expect((await cancelled).failure()?.errorText).toBe("net::ERR_ABORTED");
    } finally {
      pending.resolve();
    }
    await gl.click();
    await expect(dialog.getByRole("heading", { name: "Identificação e preço" })).toBeVisible();
    await expect(dialog.locator("model-viewer")).toHaveCount(0);
    await expect(open).toHaveCount(0);
    await close.click();

    await tabTo(page, gs);
    await page.keyboard.press("Enter");
    await tabTo(page, open);
    await page.keyboard.press("Enter");
    await expect(dialog.getByText(/Modelo 3D carregado/)).toBeVisible();
    if (localGlb && draco) expect(wasmRequests).toBe(2);
    const viewer = dialog.locator("model-viewer");
    const orbit = () => viewer.evaluate(el => (el as HTMLElement & { getCameraOrbit(): { theta: number } }).getCameraOrbit().theta);
    const angle = await orbit();
    if (evidence) await viewer.screenshot({ path: join(evidence, "rd14-modelo-320.png") });
    await page.keyboard.press("Tab");
    await expect(dialog.locator(".vehicle-viewer")).toHaveCSS("outline-style", "solid");
    await page.keyboard.press("ArrowLeft");
    await expect.poll(orbit).not.toBe(angle);
    if (evidence) await viewer.screenshot({ path: join(evidence, "rd14-modelo-girado-320.png") });
    await page.keyboard.press("Shift+Tab");
    await expect(dialog.getByRole("button", { name: "Voltar à imagem" })).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(open).toBeFocused();
    await expect(viewer).toHaveCount(0);
    if (process.env.RD14_LOCAL_POSTER) {
      const image = dialog.getByRole("img", { name: /Imagem do exterior de BYD Dolphin Mini GS/ });
      await expect.poll(() => image.evaluate(el => (el as HTMLImageElement).naturalWidth)).toBe(dolphinMini.cover.width);
    }
    await expect(dialog.getByRole("link", { name: "CC BY 4.0" })).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(gs).toBeFocused();
    await tabTo(page, gl);
    await page.keyboard.press("Enter");
    await expect(dialog.getByRole("heading", { name: "Identificação e preço" })).toBeVisible();
    await expect(open).toHaveCount(0);
    await page.keyboard.press("Escape");
    await expect(gl).toBeFocused();
    await page.getByRole("button", { name: "Comparar", exact: true }).click();
    await expect(dialog.getByRole("heading", { name: "Identificação e preço" })).toBeVisible();
    expect(requests).toEqual(Array(4).fill(modelUrl));
    if (evidence) await writeFile(join(evidence, "rd14-rede-local.json"), JSON.stringify({
      browser: `Chromium ${browser.version()}`, viewport: page.viewportSize(), revision: dolphinMini.catalogBase,
      localGlb: Boolean(localGlb), before, after: requests, responses,
    }, null, 2));

    // Use a fresh document so a previously decoded poster cannot mask the 404.
    usePhoto = true;
    await search();
    await gs.click();
    const photo = dialog.getByRole("img", { name: /Foto de BYD Dolphin Mini GS/ });
    await expect.poll(() => photo.evaluate(el => (el as HTMLImageElement).naturalWidth)).toBe(64);
    await expect(dialog.getByText(/^Modelo 3D adaptado de/)).toBeVisible();
  });
});

test("texto, fontes e correção por teclado em 320 px usam a mesma revisão e preços do manual", async ({ page }) => {
  expect((await page.goto("/"))?.status()).toBe(200);
  await fits(page);
  const query = page.getByLabel("Que carro você procura?");
  const price = page.getByLabel("Teto de preço");
  const manual = page.getByRole("button", { name: "Buscar com estes filtros" });
  const submit = async (target: Locator) => {
    await tabTo(page, target);
    const response = page.waitForResponse(r => r.url().endsWith(endpoint));
    await page.keyboard.press("Enter");
    return (await response).json();
  };
  await tabTo(page, query);
  await page.keyboard.insertText(phrase);
  const text = await submit(page.getByRole("button", { name: "Buscar por descrição" }));
  expect(text.revision).toBe("rd-04-amostra-br-2");
  await expect(price).toHaveValue("130000,00");
  await expect(page.getByRole("combobox", { name: "Câmbio", exact: true })).toHaveValue("automatic");
  await expect(page.getByRole("article")).toHaveCount(3);
  expect(await submit(manual)).toEqual(text);
  const sources = page.getByRole("link", { name: "Consultar fonte do preço" });
  for (const [i, result] of text.results.entries()) await expect(sources.nth(i)).toHaveAttribute("href", result.price.source.url);
  await fits(page);
  await tabTo(page, price);
  await page.keyboard.press("ControlOrMeta+a");
  await page.keyboard.insertText("0,29");
  const empty = await submit(manual);
  expect(empty.filters.maxPriceCents).toBe(29);
  await expect(page.getByText(/Nenhuma versão atende/)).toBeVisible();
  await expect(query).toHaveValue(phrase);
  await fits(page);
  await tabTo(page, price);
  await page.keyboard.press("ControlOrMeta+a");
  await page.keyboard.press("Backspace");
  expect((await submit(manual)).filters).not.toHaveProperty("maxPriceCents");
  const sourceUrl = await sources.first().getAttribute("href");
  expect(sourceUrl).toBeTruthy();
  await tabTo(page, sources.first());
  // Exercita a navegação sem depender do site externo na CI.
  await page.route(sourceUrl!.split("#")[0], route => route.fulfill({ body: "Fonte de teste", contentType: "text/plain" }));
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(sourceUrl!);
});

test("esclarecimento, limite e falha textual preservam o pedido e permitem recuperar pelo manual", async ({ page }) => {
  await page.goto("/");
  const query = page.getByLabel("Que carro você procura?");
  const manual = page.getByRole("button", { name: "Buscar com estes filtros" });
  for (const [phrase, message] of [
    ["Até R$ 1.500 por mês", /Qual é o preço total/], ["Simular limite", /Limite de interpretações/],
    ["Simular indisponibilidade", /interpretação está indisponível/],
  ] as const) {
    await query.fill(phrase);
    await page.getByRole("button", { name: "Buscar por descrição" }).click();
    await expect(page.getByRole("status")).toContainText(message, { timeout: 5000 });
    await expect(page.getByRole("article")).toHaveCount(0);
    await expect(query).toHaveValue(phrase);
    await expect(manual).toBeVisible();
    if (phrase === "Até R$ 1.500 por mês") continue;
    await page.getByLabel("Teto de preço").fill("96690");
    const recovery = page.waitForResponse(r => r.url().endsWith(endpoint));
    await manual.click();
    const result = await recovery;
    expect(result.status()).toBe(200);
    const body = await result.json();
    expect(body.revision).toBe("rd-04-amostra-br-2");
    expect(body.results.map((row: { versionId: string }) => row.versionId)).toEqual(["vw-polo-g6-2026-mpi-m5-track"]);
    await expect(query).toHaveValue(phrase);
    await expect(page.getByRole("article")).toHaveCount(1);
    await page.getByLabel("Teto de preço").fill("");
  }
  await page.getByLabel("Carga útil mínima").fill("800");
  await page.getByRole("button", { name: "Buscar com estes filtros" }).click();
  await expect(page.getByText(/Faltam dados para confirmar 2/)).toBeVisible();
});

test("busca manual direta valida o teto e preserva o resultado mais recente", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Abrir busca manual" }).click();
  const price = page.getByLabel("Teto de preço");
  const search = page.getByRole("button", { name: "Buscar com estes filtros" });
  await price.fill("1,255");
  await search.click();
  await expect(page.getByRole("status")).toContainText("Informe o teto");
  let release!: () => void;
  const delayed = new Promise<void>(resolve => { release = resolve; });
  await page.route("**" + endpoint, async route => {
    if (route.request().postDataJSON().filters.maxPriceCents !== 0) return route.continue();
    const result = await route.fetch();
    await delayed;
    await route.fulfill({ response: result });
  });
  await price.fill("0");
  await search.click();
  await expect(page.getByRole("status")).toHaveText("Consultando…");
  await price.fill("");
  await search.click();
  await expect(page.getByRole("article")).toHaveCount(3);
  release();
  await expect(page.getByRole("status")).toContainText("Versões encontradas");
});

test("rota responde com 400 a corpo excessivo e UTF-8 inválido", async ({ request }) => {
  for (const data of [" ".repeat(4097), Buffer.from([0xff])]) {
    const result = await request.post(endpoint, { data, headers: { "Content-Type": "application/json" } });
    expect(result.status()).toBe(400);
    expect(await result.json()).toEqual({ status: "error", code: "invalid_request" });
  }
});

test("RD-19: rejeita submissão entre sites e texto simples antes da interpretação", async ({ request }) => {
  const data = JSON.stringify({ mode: "text", query: phrase });
  const cases: Record<string, string>[] = [
    { "Content-Type": "text/plain" },
    { "Content-Type": "application/json", "Sec-Fetch-Site": "cross-site" },
  ];
  for (const headers of cases) {
    const result = await request.post(endpoint, { data, headers });
    expect(result.status()).toBe(400);
    expect(await result.json()).toEqual({ status: "error", code: "invalid_request" });
  }
  const home = await request.get("/");
  expect(home.headers()["content-security-policy"]).toContain("frame-ancestors 'none'");
  expect(home.headers()["x-content-type-options"]).toBe("nosniff");
});

test("sem chave nem banco a home abre, mantém o texto e distingue as duas falhas", async ({ page }) => {
  expect((await page.goto("http://127.0.0.1:3101"))?.status()).toBe(200);
  await page.getByLabel("Que carro você procura?").fill(phrase);
  await page.getByRole("button", { name: "Buscar por descrição" }).click();
  await expect(page.getByRole("status")).toContainText("interpretação está indisponível", { timeout: 5000 });
  await page.getByRole("button", { name: "Buscar com estes filtros" }).click();
  await expect(page.getByRole("status")).toContainText("recuperação do banco");
  await expect(page.getByLabel("Que carro você procura?")).toHaveValue(phrase);
});

test("edições manuais feitas durante a interpretação não são sobrescritas", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Abrir busca manual" }).click();
  let release!: () => void;
  const delayed = new Promise<void>(resolve => { release = resolve; });
  await page.route("**" + endpoint, async route => {
    await delayed;
    await route.continue();
  });
  const query = page.getByLabel("Que carro você procura?");
  const price = page.getByLabel("Teto de preço");
  await query.fill(phrase);
  await page.getByRole("button", { name: "Buscar por descrição" }).click();
  await expect(page.getByRole("status")).toHaveText("Consultando…");
  await price.fill("95000,00");
  release();
  await expect(page.getByRole("article")).toHaveCount(3);
  await expect(price).toHaveValue("95000,00");
  await expect(page.getByText("Filtros interpretados", { exact: true })).toBeVisible();
  await fits(page);
  await page.getByRole("button", { name: "Carregar filtros da interpretação" }).click();
  await expect(price).toHaveValue("130000,00");
  await expect(page.getByRole("combobox", { name: "Câmbio", exact: true })).toHaveValue("automatic");
  await expect(page.getByRole("combobox", { name: "1ª prioridade", exact: true })).toHaveValue("luggage_space");
  await price.fill("95000,00");
  const manual = page.waitForResponse(response => response.url().endsWith(endpoint));
  await page.getByRole("button", { name: "Buscar com estes filtros" }).click();
  expect((await (await manual).json()).filters).toEqual({
    maxPriceCents: 9_500_000, transmission: "automatic", priorities: ["luggage_space"],
  });
});

test("recolher os filtros mantém a busca manual em andamento", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Abrir busca manual" }).click();
  let release!: () => void;
  const delayed = new Promise<void>(resolve => { release = resolve; });
  await page.route("**" + endpoint, async route => {
    await delayed;
    await route.continue();
  });
  await page.getByRole("button", { name: "Buscar com estes filtros" }).click();
  await expect(page.getByRole("status")).toHaveText("Consultando…");
  await page.getByRole("button", { name: "Recolher filtros" }).click();
  await expect(page.getByRole("status")).toHaveText("Consultando…");
  release();
  await expect(page.getByRole("article")).toHaveCount(3);
  await expect(page.getByRole("button", { name: "Abrir busca manual" })).toHaveAttribute("aria-expanded", "false");
});

test("busca e fontes funcionam sem APIs Unicode e URL recentes, com texto normalizado", async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(String.prototype, "isWellFormed", { value: undefined });
    Object.defineProperty(URL, "parse", { value: undefined });
  });
  await page.goto("/");
  const original = " ".repeat(4096) + phrase;
  const query = page.getByLabel("Que carro você procura?");
  await query.fill(original);
  const request = page.waitForRequest(r => r.url().endsWith(endpoint));
  await page.getByRole("button", { name: "Buscar por descrição" }).click();
  expect((await request).postDataJSON()).toEqual({ mode: "text", query: phrase });
  await expect(page.getByRole("link", { name: "Consultar fonte do preço" })).toHaveCount(3);
  await expect(query).toHaveValue(original);
});

test("exclusão interpretada permanece na busca manual e pode ser retirada", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("Que carro você procura?").fill("Quero um SUV. Sem câmbio manual.");
  const interpreted = page.waitForResponse(response => response.url().endsWith(endpoint));
  await page.getByRole("button", { name: "Buscar por descrição" }).click();
  const first = await (await interpreted).json();
  expect(first.filters).toEqual({ bodyType: "suv", excludedTransmissions: ["manual"] });
  const excluded = page.getByRole("group", { name: "Câmbios a excluir" }).getByRole("checkbox", { name: "Manual", exact: true });
  await expect(excluded).toBeChecked();
  const manual = page.waitForResponse(response => response.url().endsWith(endpoint));
  await page.getByRole("button", { name: "Buscar com estes filtros" }).click();
  expect(await (await manual).json()).toEqual(first);
  await excluded.uncheck();
  const edited = page.waitForResponse(response => response.url().endsWith(endpoint));
  await page.getByRole("button", { name: "Buscar com estes filtros" }).click();
  expect((await (await edited).json()).filters).toEqual({ bodyType: "suv" });
  await fits(page);
});

test("busca duas carrocerias, preserva o filtro comum e permite corrigir só um teto", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("Que carro você procura?").fill("Quero um hatch até R$ 103 mil ou um SUV até R$ 112 mil. Quero câmbio manual.");
  const request = page.waitForResponse(response => response.url().endsWith(endpoint));
  await page.getByRole("button", { name: "Buscar por descrição" }).click();
  const body = await (await request).json();
  expect(body.status).toBe("ok");
  expect(body.filters).toEqual({
    bodyBudgets: [{ bodyType: "hatchback", maxPriceCents: 10_300_000 }, { bodyType: "suv", maxPriceCents: 11_200_000 }],
    transmission: "manual",
  });
  expect(body.results.map((result: { versionId: string }) => result.versionId)).toEqual([
    "vw-polo-g6-2026-mpi-m5-track", "vw-tera-g1-2026-mpi-m5",
  ]);
  await expect(page.getByRole("article")).toHaveCount(2);
  await expect(page.getByLabel("Teto de preço (R$)")).toHaveValue("");
  await expect(page.getByLabel("SUV até (R$)")).toHaveValue("112000,00");
  await page.getByLabel("Hatch até (R$)").fill("95.000,00");
  const edited = page.waitForResponse(response => response.url().endsWith(endpoint));
  await page.getByRole("button", { name: "Buscar com estes filtros" }).click();
  const manual = await (await edited).json();
  expect(manual.filters).toEqual({
    bodyBudgets: [{ bodyType: "hatchback", maxPriceCents: 9_500_000 }, { bodyType: "suv", maxPriceCents: 11_200_000 }],
    transmission: "manual",
  });
  expect(manual.results.map((result: { versionId: string }) => result.versionId)).toEqual(["vw-tera-g1-2026-mpi-m5"]);
  await fits(page);
});

test("edição manual muda o câmbio de uma carroceria e conserva os critérios da outra", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("Que carro você procura?").fill("Quero hatch manual até R$ 121 mil ou SUV automático até R$ 134 mil. Exijo ISOFIX.");
  const request = page.waitForResponse(response => response.url().endsWith(endpoint));
  await page.getByRole("button", { name: "Buscar por descrição" }).click();
  const body = await (await request).json();
  expect(body.status).toBe("ok");
  expect(body.filters).toEqual({
    bodyBudgets: [
      { bodyType: "hatchback", maxPriceCents: 12_100_000, transmission: "manual" },
      { bodyType: "suv", maxPriceCents: 13_400_000, transmission: "automatic" },
    ],
    requiresIsofix: true,
  });
  expect(body.results.map((result: { versionId: string }) => result.versionId)).toEqual([
    "vw-polo-g6-2026-mpi-m5-track", "vw-tera-g1-2026-170-tsi-a6-comfort",
  ]);
  await expect(page.getByRole("combobox", { name: "Câmbio", exact: true })).toHaveValue("");
  await expect(page.getByRole("combobox", { name: "Câmbio · SUV", exact: true })).toHaveValue("automatic");
  const hatchBudget = page.getByLabel("Hatch até (R$)");
  await hatchBudget.clear();
  await page.getByRole("button", { name: "Buscar com estes filtros" }).click();
  await expect(page.getByRole("status")).toHaveText("Informe o teto da carroceria com câmbio específico.");
  await hatchBudget.fill("121.000,00");
  await page.getByRole("combobox", { name: "Câmbio · Hatch", exact: true }).selectOption("automatic");
  const edited = page.waitForResponse(response => response.url().endsWith(endpoint));
  await page.getByRole("button", { name: "Buscar com estes filtros" }).click();
  const manual = await (await edited).json();
  expect(manual.filters).toEqual({
    bodyBudgets: [
      { bodyType: "hatchback", maxPriceCents: 12_100_000, transmission: "automatic" },
      { bodyType: "suv", maxPriceCents: 13_400_000, transmission: "automatic" },
    ],
    requiresIsofix: true,
  });
  expect(manual.results.map((result: { versionId: string }) => result.versionId)).toEqual([
    "byd-dolphin-mini-g1-2027-gl-30-08-kwh", "byd-dolphin-mini-g1-2027-gs-38-88-kwh",
    "vw-tera-g1-2026-170-tsi-a6-comfort",
  ]);
  await fits(page);
});

test.describe("fichas e comparação com a RD-11", () => {
  test.use({ baseURL: "http://127.0.0.1:3102" });
  test("RD-17: modelo, teto e esclarecimento sem Groq, com edição e recuperação manual", async ({ page }) => {
    await page.goto("/");
    const query = page.getByLabel("Que carro você procura?");
    const submit = page.getByRole("button", { name: "Buscar por descrição" });
    const manual = page.getByRole("button", { name: "Buscar com estes filtros" });
    const vehicle = page.getByLabel("Modelo ou versão");
    const cards = page.getByRole("article");
    const status = page.getByRole("status");
    const search = async (phrase: string) => {
      await query.fill(phrase);
      await submit.press("Enter");
      await expect(status).not.toHaveText("Consultando…");
      await expect(query).toHaveValue(phrase);
    };
    await search("Volkswagen Polo");
    await expect(cards).toHaveCount(1);
    await expect(cards.first()).toContainText("Volkswagen Polo Track");
    await expect(cards.first()).toContainText("R$ 96.690,00");
    await expect(vehicle).toHaveValue("Volkswagen Polo");
    await expect(page.getByText("Revisão rd-11-br-1")).toBeVisible();
    const poloSource = await cards.first().getByRole("link", { name: "Consultar fonte do preço" }).getAttribute("href");
    await search("VW Polo manual até R$ 90 mil");
    const result = page.getByRole("region", { name: "Resultado da busca" });
    await expect(result).toContainText("O menor preço de tabela de Volkswagen Polo");
    await expect(result).toContainText("R$ 96.690,00, acima do teto de R$ 90.000,00");
    await expect(result.getByRole("link", { name: "Consultar fonte do preço" })).toHaveAttribute("href", poloSource!);
    await expect(cards).toHaveCount(0);
    await expect(vehicle).toHaveValue("Volkswagen Polo");
    await expect(page.getByLabel("Teto de preço")).toHaveValue("90000,00");
    const edit = page.getByRole("button", { name: "Editar orçamento" });
    await tabTo(page, edit);
    await page.keyboard.press("Enter");
    const price = page.getByLabel("Teto de preço");
    await expect(price).toBeFocused();
    await expect(price).toHaveCSS("outline-style", "solid");
    await page.keyboard.press("ControlOrMeta+a");
    await page.keyboard.insertText("96.690,00");
    await tabTo(page, manual);
    await page.keyboard.press("Enter");
    await expect(cards).toHaveCount(1);
    await expect(cards.first()).toContainText("Volkswagen Polo Track");
    await expect(vehicle).toHaveValue("Volkswagen Polo");
    await price.fill("90.000,00");
    await manual.press("Enter");
    await expect(edit).toBeVisible();
    await expect(cards).toHaveCount(0);
    await page.getByRole("button", { name: "Recolher filtros" }).click();
    await edit.press("Enter");
    await expect(price).toBeFocused();
    await expect(vehicle).toHaveValue("Volkswagen Polo");
    await vehicle.fill("Modelo inexistente");
    await manual.press("Enter");
    await expect(result).toContainText("Não encontramos esse modelo ou versão no catálogo publicado.");
    await expect(edit).toHaveCount(0);
    await page.getByRole("button", { name: "Editar modelo ou versão" }).press("Enter");
    await expect(vehicle).toBeFocused();
    await vehicle.fill("Onix Plus");
    await page.getByLabel("Teto de preço").fill("");
    await manual.press("Enter");
    await expect(cards.first()).toContainText("Onix Plus");
    await expect(cards).toHaveCount(1);
    for (const phrase of ["Viajo com crianças", "Quero um carro confortável para viajar com a família",
      "Quero um carro esportivo e potente", "Modelo inexistente", "Polo com teto solar"]) {
      await search(phrase);
      await expect(status).toContainText(/Reformule|requisito que o catálogo/);
      await expect(cards).toHaveCount(0);
      await expect(page.getByText("Nenhuma versão confirmada")).toHaveCount(0);
      await expect(manual).toBeVisible();
    }
    await expect(vehicle).toHaveValue("Volkswagen Polo");
    await search("Viajo com crianças e preciso de ISOFIX");
    await expect(page.getByLabel("Exigir ISOFIX de série")).toBeChecked();
    await expect(page.getByLabel("Mínimo de lugares")).toHaveValue("");
    await expect(cards).toHaveCount(3);
    await search("Quero um carro econômico para usar na cidade");
    await expect(page.getByRole("combobox", { name: "1ª prioridade" })).toHaveValue("city_efficiency");
    await expect(cards).toHaveCount(3);
    await fits(page);
  });
  const revision = "rd-11-br-1";
  const sedan = "chevrolet-onix-plus-g2-2026-10t-a6-turbo-at";
  const sedanManual = "chevrolet-onix-plus-g2-2026-10-m6-mt";
  const evidence = process.env.RD12_EVIDENCE_DIR;

  async function narrowPanel(dialog: Locator) {
    expect(await dialog.evaluate(element => element.scrollWidth <= element.clientWidth)).toBe(true);
    expect(await dialog.locator(".version-panel-body").evaluate(element => element.scrollWidth <= element.clientWidth)).toBe(true);
    await expect(dialog.getByRole("rowheader", { name: "Porta-malas (L)", exact: true })).toHaveCount(1);
    await expect(dialog.getByRole("rowheader", { name: "Carga útil (kg)", exact: true })).toHaveCount(1);
  }

  async function inspectComparisonPrices(page: Page, dialog: Locator, name: string) {
    await tabTo(page, dialog.getByRole("link", { name: /^Consultar fonte do preço de / }).first());
    await expect(dialog.getByRole("button", { name: "Fechar", exact: true })).toBeInViewport({ ratio: 1 });
    if (evidence) await dialog.screenshot({ path: join(evidence, name) });
  }

  test("ficha e comparação de duas ou três versões por teclado em 320 px", async ({ page, context }) => {
    await page.goto("/");
    const manual = page.getByRole("button", { name: "Abrir busca manual" });
    const submit = page.getByRole("button", { name: "Buscar com estes filtros" });
    const price = page.getByLabel("Teto de preço (R$)");
    const body = page.getByRole("combobox", { name: "Carroceria", exact: true });
    const transmission = page.getByRole("combobox", { name: "Câmbio", exact: true });
    const cards = page.getByRole("article");
    const compare = page.getByRole("button", { name: "Comparar", exact: true });
    const dialog = page.getByRole("dialog");
    const close = dialog.getByRole("button", { name: "Fechar", exact: true });
    const checks = page.getByRole("checkbox", { name: /^Selecionar .* para comparar$/ });
    const selectedChecks = checks.and(page.getByRole("checkbox", { checked: true }));

    await tabTo(page, manual);
    await page.keyboard.press("Enter");
    await tabTo(page, price);
    await page.keyboard.insertText("121.190,00");
    await tabTo(page, body);
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("ArrowDown");
    await expect(body).toHaveValue("sedan");
    await tabTo(page, transmission);
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("ArrowDown");
    await expect(transmission).toHaveValue("automatic");
    await tabTo(page, submit);
    await page.keyboard.press("Enter");
    await expect(cards).toHaveCount(1);

    const profile = cards.first().getByRole("button", { name: /^Ver ficha/ });
    await expect(profile).toHaveAccessibleName(/Onix Plus Turbo AT .* · ano-modelo 2026/);
    const source = await cards.first().getByRole("link", { name: "Consultar fonte do preço" }).getAttribute("href");
    await tabTo(page, profile);
    await page.keyboard.press("Enter");
    await expect(dialog.getByRole("heading", { name: "Ficha da versão" })).toBeVisible();
    await expect(close).toBeFocused();
    const panelLink = dialog.getByRole("link", { name: /^Consultar fonte do preço de / });
    await expect(panelLink).toHaveAttribute("href", source!);
    await expect(dialog.getByText("R$ 121.190,00")).toBeVisible();
    await expect(dialog.locator("time")).toHaveText("01/01/2026");
    await expect(dialog.getByText("p. 10, PREÇO NACIONAL, linha 5A69HT R8B")).toBeVisible();
    await expect(dialog.getByRole("row", { name: "Autonomia Indisponível", exact: true })).toBeVisible();
    await narrowPanel(dialog);
    if (evidence) await dialog.screenshot({ path: join(evidence, "ficha-320.png") });

    await context.route(source!.split("#")[0], route => route.fulfill({ body: "Fonte de teste", contentType: "text/plain" }));
    await tabTo(page, panelLink);
    await expect(panelLink).toBeInViewport({ ratio: 1 });
    await expect(dialog.getByRole("button", { name: "Fechar", exact: true })).toBeInViewport({ ratio: 1 });
    const popup = page.waitForEvent("popup");
    await page.keyboard.press("Enter");
    const sourcePage = await popup;
    await expect(sourcePage).toHaveURL(source!);
    await sourcePage.close();
    await expect(dialog).toBeVisible();
    await expect(panelLink).toBeFocused();
    await page.keyboard.press("Shift+Tab");
    await expect(close).toBeFocused();
    await expect(close).toHaveCSS("outline-style", "solid");
    await page.keyboard.press("Enter");
    await expect(profile).toBeFocused();
    await expect(price).toHaveValue("121.190,00");

    for (const ceiling of ["121.189,99", "121.190,00"]) {
      await tabTo(page, price);
      await page.keyboard.press("ControlOrMeta+a");
      await page.keyboard.insertText(ceiling);
      await tabTo(page, submit);
      await page.keyboard.press("Enter");
      await expect(page.getByText(`Revisão ${revision}`, { exact: true })).toBeVisible();
      await expect(body).toHaveValue("sedan");
      await expect(transmission).toHaveValue("automatic");
      if (ceiling === "121.189,99") {
        await expect(page.getByText(/Nenhuma versão atende a todos os critérios/)).toBeVisible();
        await expect(cards).toHaveCount(0);
      } else {
        await expect(cards).toHaveCount(1);
        await expect(cards.first().getByText("R$ 121.190,00")).toBeVisible();
        await expect(cards.first().getByRole("link", { name: "Consultar fonte do preço" })).toHaveAttribute("href", source!);
      }
    }

    await tabTo(page, transmission);
    await page.keyboard.press("Home");
    await tabTo(page, submit);
    await page.keyboard.press("Enter");
    await expect(cards).toHaveCount(2);
    await expect(compare).toBeDisabled();
    const cardSources = cards.getByRole("link", { name: "Consultar fonte do preço" });
    const sourceUrls = await Promise.all([cardSources.nth(0).getAttribute("href"), cardSources.nth(1).getAttribute("href")]);
    // A ordem da comparação é a dos cartões, mesmo quando marcados do último ao primeiro.
    await tabTo(page, checks.nth(1));
    await page.keyboard.press("Space");
    await tabTo(page, checks.nth(0));
    await page.keyboard.press("Space");
    await tabTo(page, compare);
    await page.keyboard.press("Enter");
    await expect(dialog.getByRole("heading", { name: "Comparação de 2 versões" })).toBeVisible();
    const remove = dialog.getByRole("button", { name: /^Remover / });
    await expect(remove).toHaveCount(2);
    const priceSources = dialog.getByRole("link", { name: /^Consultar fonte do preço de / });
    await expect(priceSources.nth(0)).toHaveAccessibleName(/1\.0 MT/);
    await expect(priceSources.nth(1)).toHaveAccessibleName(/Turbo AT/);
    await expect(priceSources.nth(0)).toHaveAttribute("href", sourceUrls[0]!);
    await expect(priceSources.nth(1)).toHaveAttribute("href", sourceUrls[1]!);
    const priceCells = dialog.getByRole("row").filter({ has: page.getByRole("rowheader", { name: "Preço de tabela", exact: true }) })
      .getByRole("cell");
    await expect(priceCells.nth(0)).toContainText("p. 9, PREÇO NACIONAL, linha 5A69AT R8A");
    await expect(priceCells.nth(1)).toContainText("p. 10, PREÇO NACIONAL, linha 5A69HT R8B");
    expect(await priceCells.nth(1).evaluate(cell => (cell.getAttribute("headers") ?? "").split(" ")
      .map(id => document.getElementById(id)?.getAttribute("scope")))).toEqual(["row", "col"]);
    await narrowPanel(dialog);
    await inspectComparisonPrices(page, dialog, "comparacao-2-320.png");
    await tabTo(page, remove.last());
    await page.keyboard.press("Enter");
    await expect(dialog).toHaveCount(0);
    await expect(checks.last()).toBeFocused();
    await expect(checks.last()).not.toBeChecked();
    await expect(checks.first()).toBeChecked();
    await expect(compare).toBeDisabled();

    await tabTo(page, body);
    await page.keyboard.press("Home");
    await page.keyboard.press("ArrowDown");
    await expect(body).toHaveValue("hatchback");
    await tabTo(page, transmission);
    await page.keyboard.press("ArrowDown");
    await expect(transmission).toHaveValue("manual");
    await tabTo(page, price);
    await page.keyboard.press("ControlOrMeta+a");
    await page.keyboard.insertText("100.000,00");
    const seats = page.getByLabel("Mínimo de lugares");
    await tabTo(page, seats);
    await page.keyboard.insertText("5");
    await expect(seats).toHaveValue("5");
    await tabTo(page, submit);
    await page.keyboard.press("Enter");
    await expect(cards).toHaveCount(3);
    await expect(selectedChecks).toHaveCount(0);
    for (let i = 0; i < 2; i++) {
      await tabTo(page, checks.nth(i));
      await page.keyboard.press("Space");
    }
    await tabTo(page, compare);
    await page.keyboard.press("Enter");
    await expect(dialog.getByRole("heading", { name: "Comparação de 2 versões" })).toBeVisible();
    await expect(remove.nth(0)).toHaveAccessibleName(/Mobi Like/);
    await expect(remove.nth(1)).toHaveAccessibleName(/Argo Drive/);
    await inspectComparisonPrices(page, dialog, "hatches-2-320.png");
    await page.keyboard.press("Escape");
    await expect(compare).toBeFocused();
    await tabTo(page, checks.nth(2));
    await page.keyboard.press("Space");
    await tabTo(page, compare);
    await page.keyboard.press("Enter");
    await expect(dialog.getByRole("heading", { name: "Comparação de 3 versões" })).toBeVisible();
    await expect(dialog.getByRole("button", { name: /Remover .*(Mobi|Argo|HB20)/ })).toHaveCount(3);
    const hatchSources = cards.getByRole("link", { name: "Consultar fonte do preço" });
    const hatchPrices = [
      { name: "Mobi Like", price: "R$ 79.060,00" },
      { name: "Argo Drive", price: "R$ 92.990,00" },
      { name: "HB20 Comfort", price: "R$ 96.140,00" },
    ];
    await expect(priceSources).toHaveCount(hatchPrices.length);
    for (const [index, { name, price }] of hatchPrices.entries()) {
      const cell = priceCells.nth(index);
      await expect(cell.locator(".spec-cell-context")).toBeVisible();
      await expect(cell).toContainText(name);
      await expect(cell).toContainText(price);
      await expect(priceSources.nth(index)).toHaveAccessibleName(new RegExp(name));
      await expect(priceSources.nth(index)).toHaveAttribute("href", (await hatchSources.nth(index).getAttribute("href"))!);
    }
    const payload = dialog.getByRole("row").filter({ has: page.getByRole("rowheader", { name: "Carga útil (kg)" }) });
    const unavailable = payload.getByRole("cell").filter({ hasText: "Indisponível" });
    await expect(unavailable).toHaveCount(1);
    await expect(unavailable).toContainText("HB20 Comfort");
    await expect(unavailable.locator(".spec-cell-context")).toBeVisible();
    await expect(payload.locator(".spec-value > strong").first()).toHaveCSS("display", "block");
    if (evidence) await payload.screenshot({ path: join(evidence, "carga-util-320.png") });
    await narrowPanel(dialog);
    await inspectComparisonPrices(page, dialog, "comparacao-3-320.png");

    const [mobiSource, hb20Source] = await Promise.all([
      hatchSources.nth(0).getAttribute("href"),
      hatchSources.nth(2).getAttribute("href"),
    ]);
    await tabTo(page, dialog.getByRole("button", { name: /^Remover .*Argo/ }));
    const remainingRequest = page.waitForRequest(request => new URL(request.url()).pathname === versionsEndpoint);
    await page.keyboard.press("Space");
    const params = new URL((await remainingRequest).url()).searchParams;
    expect(params.get("revision")).toBe(revision);
    expect(params.getAll("versionId")).toEqual(["fiat-mobi-g1-2026-10-m5-like", "hyundai-hb20-g2-2027-10-m5-comfort"]);
    await expect(dialog.getByRole("heading", { name: "Comparação de 2 versões" })).toBeVisible();
    await expect(close).toBeFocused();
    await expect(close).toHaveCSS("outline-style", "solid");
    await expect(priceSources).toHaveCount(2);
    await expect(priceSources.nth(0)).toHaveAccessibleName(/Mobi/);
    await expect(priceSources.nth(0)).toHaveAttribute("href", mobiSource!);
    await expect(priceSources.nth(1)).toHaveAccessibleName(/HB20/);
    await expect(priceSources.nth(1)).toHaveAttribute("href", hb20Source!);
    await page.keyboard.press("Enter");
    await expect(compare).toBeFocused();
    await expect(checks.nth(0)).toBeChecked();
    await expect(checks.nth(1)).not.toBeChecked();
    await expect(checks.nth(2)).toBeChecked();
    await tabTo(page, submit);
    await page.keyboard.press("Enter");
    await expect(cards).toHaveCount(3);
    await expect(selectedChecks).toHaveCount(0);
    await expect(compare).toBeDisabled(); // Nova busca, mesma revisão e mesmos IDs.
    await tabTo(page, price);
    await page.keyboard.press("ControlOrMeta+a");
    await page.keyboard.insertText("0,29");
    await tabTo(page, submit);
    await page.keyboard.press("Enter");
    await expect(page.getByRole("heading", { name: "Nenhuma versão confirmada" })).toBeVisible();
    await expect(page.getByText(/Ajuste os filtros e busque novamente/)).toBeVisible();
    await expect(checks).toHaveCount(0);
    await expect(dialog).toHaveCount(0);
    await fits(page);

    await tabTo(page, price);
    await page.keyboard.press("ControlOrMeta+a");
    await page.keyboard.insertText("100.000,00");
    await tabTo(page, submit);
    await page.keyboard.press("Space");
    await expect(cards).toHaveCount(3);
    await expect(selectedChecks).toHaveCount(0);
    await expect(compare).toBeDisabled();
    await expect(page.getByText(`Revisão ${revision}`, { exact: true })).toBeVisible();
    await fits(page);
  });

  test("preserva a referência mensal dos Yaris Cross nos cartões, ficha e comparação", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "Abrir busca manual" }).click();
    await page.getByRole("combobox", { name: "Carroceria", exact: true }).selectOption("suv");
    await page.getByRole("combobox", { name: "Câmbio", exact: true }).selectOption("cvt");
    await page.getByRole("button", { name: "Buscar com estes filtros" }).click();

    const cards = page.getByRole("article");
    await expect(cards).toHaveCount(2);
    await expect(cards.locator("time")).toHaveText(["05/2026", "05/2026"]);
    await expect(cards.locator("time").first()).toHaveAttribute("datetime", "2026-05");
    await expect(cards.first().getByText(/centavos em 2026-05\./)).toBeVisible();
    await cards.first().getByRole("button", { name: /^Ver ficha de Toyota Yaris Cross/ }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog.locator("time")).toHaveText("05/2026");
    await dialog.getByRole("button", { name: "Fechar", exact: true }).click();

    for (const card of await cards.all()) await card.getByRole("checkbox").check();
    await page.getByRole("button", { name: "Comparar", exact: true }).click();
    await expect(dialog.locator("time")).toHaveText(["05/2026", "05/2026"]);
  });

  test("exibe consumo urbano e rodoviário em grupos distintos com o motivo", async ({ page }) => {
    await page.goto("/");
    await tabTo(page, page.getByRole("button", { name: "Abrir busca manual" }));
    await page.keyboard.press("Enter");
    const body = page.getByRole("combobox", { name: "Carroceria", exact: true });
    await tabTo(page, body);
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("ArrowDown");
    await expect(body).toHaveValue("sedan");
    await tabTo(page, page.getByRole("button", { name: "Buscar com estes filtros" }));
    await page.keyboard.press("Enter");
    const checks = page.getByRole("checkbox", { name: /^Selecionar .* para comparar$/ });
    await expect(checks).toHaveCount(2);
    for (const check of await checks.all()) {
      await tabTo(page, check);
      await page.keyboard.press("Space");
    }
    await page.route(`**${versionsEndpoint}?*`, async route => {
      const response = await route.fetch();
      const parsed = versionResponse.parse({ http: response.status(), body: await response.json() });
      if (parsed.http !== 200) throw new Error("Falha ao preparar fichas para o teste de consumo");
      for (const [i, version] of parsed.body.versions.entries()) {
        const cycle = i === 0 ? "city" : "highway";
        const measure = version.markers.find(marker => marker.field === "consumption" && marker.cycle === cycle
          && marker.fuel === "gasoline")!;
        version.markers = [...version.markers.filter(marker => marker.field !== "consumption"),
          { ...measure, value: i === 0 ? 12 : 14 }];
      }
      await route.fulfill({ response, json: parsed.body });
    });
    await tabTo(page, page.getByRole("button", { name: "Comparar", exact: true }));
    await page.keyboard.press("Enter");
    const economy = page.getByRole("table", { name: "Economia" });
    for (const [cycle, value] of [["Urbano", "12 km/L"], ["Rodoviário", "14 km/L"]]) {
      const row = economy.getByRole("row").filter({ has: page.getByRole("rowheader", { name: new RegExp(`Consumo .*${cycle}`) }) });
      await expect(row).toContainText(value);
      await expect(row).toContainText("Comparação direta suspensa por diferença de ciclo");
      await tabTo(page, row.getByRole("link", { name: new RegExp(`^Fonte de Consumo · Gasolina · ${cycle}`) }));
    }
  });

  test("descarta fichas atrasadas após fechar, remover uma versão ou buscar novamente", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "Abrir busca manual" }).click();
    const submit = page.getByRole("button", { name: "Buscar com estes filtros" });
    await submit.click();
    const cards = page.getByRole("article");
    await expect(cards).toHaveCount(3);
    const open = cards.first().getByRole("button", { name: /^Ver ficha/ });
    const dialog = page.getByRole("dialog");
    const compare = page.getByRole("button", { name: "Comparar", exact: true });
    let release!: () => void;
    let finished!: () => void;
    let delayed = new Promise<void>(resolve => { release = resolve; });
    let delivered = new Promise<void>(resolve => { finished = resolve; });
    await page.route(`**${versionsEndpoint}?*`, async route => {
      const ids = new URL(route.request().url()).searchParams.getAll("versionId");
      if (ids.length === 2) return route.continue();
      const wait = delayed;
      const done = finished;
      try {
        const actual = await route.fetch();
        await wait;
        await route.fulfill({ response: actual });
      } finally { done(); }
    });
    const waitsForDetails = () => page.waitForRequest(r => new URL(r.url()).pathname === versionsEndpoint);
    const pendingProfile = waitsForDetails();
    await open.click();
    await pendingProfile;
    await expect(dialog.getByRole("status")).toContainText("Carregando");
    await page.keyboard.press("Escape");
    await expect(open).toBeFocused();
    await submit.click();
    await expect(cards).toHaveCount(3);
    release();
    await delivered;
    await expect(dialog).toHaveCount(0);

    delayed = new Promise<void>(resolve => { release = resolve; });
    delivered = new Promise<void>(resolve => { finished = resolve; });
    const checks = page.getByRole("checkbox", { name: /^Selecionar .* para comparar$/ });
    for (let i = 0; i < 3; i++) await checks.nth(i).check();
    const pendingComparison = waitsForDetails();
    await compare.click();
    await pendingComparison;
    await expect(dialog.getByRole("status")).toContainText("Carregando");
    await dialog.getByRole("button", { name: /^Remover / }).last().click();
    await expect(dialog.getByRole("heading", { name: "Comparação de 2 versões" })).toBeVisible();
    await expect(dialog.getByRole("link", { name: /^Consultar fonte do preço de / })).toHaveCount(2);
    release();
    await delivered;
    await expect(dialog.getByRole("link", { name: /^Consultar fonte do preço de / })).toHaveCount(2);
  });

  test("mensagem recuperável, retorno inválido e revisão expirada", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "Abrir busca manual" }).click();
    const price = page.getByLabel("Teto de preço (R$)");
    await price.fill("100.000,00");
    await page.getByRole("button", { name: "Buscar com estes filtros" }).click();
    const open = page.getByRole("article").first().getByRole("button", { name: /^Ver ficha/ });
    const dialog = page.getByRole("dialog");
    let calls = 0;
    await page.route(`**${versionsEndpoint}?*`, async route => {
      calls++;
      if (calls === 1) return route.fulfill({ status: 503, json: {
        status: "error", code: "catalog_unavailable", message: versionErrors.catalog_unavailable,
      } });
      if (calls === 2) return route.fulfill({ status: 200, json: { status: "ok", revision, versions: [] } });
      if (calls === 3) return route.continue();
      const url = new URL(route.request().url());
      url.searchParams.set("revision", "rd-04-amostra-br-2");
      await route.fulfill({ response: await route.fetch({ url: url.href }) });
    });
    await open.click();
    const retry = dialog.getByRole("button", { name: "Tentar novamente" });
    await expect(dialog.getByRole("status")).toContainText(versionErrors.catalog_unavailable);
    await retry.click();
    await expect(dialog.getByRole("status")).toContainText(versionErrors.catalog_unavailable);
    await retry.click();
    await expect(dialog.getByRole("link", { name: /^Consultar fonte do preço de / })).toBeVisible();
    await page.keyboard.press("Escape");
    await price.fill("0,29"); // Rascunho local ainda sujeito a edição.
    await open.click();
    await expect(dialog.getByRole("status")).toContainText(versionErrors.revision_changed);
    const requery = page.waitForRequest(request => request.url().endsWith(endpoint));
    await dialog.getByRole("button", { name: "Refazer busca" }).click();
    expect((await requery).postDataJSON()).toEqual({ mode: "manual", filters: { maxPriceCents: 10_000_000 } });
    await expect(page.getByRole("status")).toBeFocused();
    await expect(dialog).toHaveCount(0);
    await expect(price).toHaveValue("0,29");
    await expect(page.getByRole("article")).toHaveCount(3);
  });

  test("rota GET valida, preserva ordem, rejeita lote parcial e evita cache", async ({ request }) => {
    const url = (rev: string, ids: string[]) => `${versionsEndpoint}?revision=${rev}${ids.map(id => `&versionId=${id}`).join("")}`;
    const examples = [
      { path: url(revision, [sedan, sedanManual]), status: 200 },
      { path: url(revision, [sedan, sedan]), status: 400 },
      { path: url(revision, [sedan, sedanManual, "polo", "tera"]), status: 400 },
      { path: url(revision, [sedan, "inexistente"]), status: 404 },
      { path: url("rd-04-amostra-br-2", [sedan]), status: 409 },
      { path: url(revision, [sedan]), origin: "http://127.0.0.1:3101", status: 503 },
    ];
    const samples = [];
    for (const example of examples) {
      const result = await request.get((example.origin ?? "") + example.path);
      expect(result.status()).toBe(example.status);
      expect(result.headers()["cache-control"]).toBe("no-store");
      const { body } = versionResponse.parse({ http: result.status(), body: await result.json() });
      if (body.status === "ok") expect(body.versions.map(version => version.versionId)).toEqual([sedan, sedanManual]);
      samples.push({
        request: `GET ${example.path}`, http: result.status(), headers: { "cache-control": result.headers()["cache-control"] },
        body: body.status === "ok" ? { ...body, versions: body.versions.map(version => ({
          ...version, markers: version.markers.filter(marker => marker.field === "consumption" && marker.fuel === "gasoline"),
        })) } : body,
      });
    }
    if (evidence) await writeFile(join(evidence, "exemplos-http.json"), JSON.stringify(samples, null, 2) + "\n");
  });
});
