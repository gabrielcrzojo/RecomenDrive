import { expect, test, type Locator, type Page } from "@playwright/test";
import { endpoint } from "../../src/recommendations/contract";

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
  for (const [phrase, message] of [
    ["Até R$ 1.500 por mês", /Qual é o preço total/], ["Simular limite", /Limite de interpretações/],
    ["Simular indisponibilidade", /interpretação está indisponível/],
  ] as const) {
    await query.fill(phrase);
    await page.getByRole("button", { name: "Buscar por descrição" }).click();
    await expect(page.getByRole("status")).toContainText(message, { timeout: 5000 });
    await expect(page.getByRole("article")).toHaveCount(0);
    await expect(query).toHaveValue(phrase);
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
    const result = await request.post(endpoint, { data });
    expect(result.status()).toBe(400);
    expect(await result.json()).toEqual({ status: "error", code: "invalid_request" });
  }
});

test("sem chave nem banco a home abre, mantém o texto e distingue as duas falhas", async ({ page }) => {
  expect((await page.goto("http://127.0.0.1:3101"))?.status()).toBe(200);
  await page.getByLabel("Que carro você procura?").fill(phrase);
  await page.getByRole("button", { name: "Buscar por descrição" }).click();
  await expect(page.getByRole("status")).toContainText("interpretação está indisponível", { timeout: 5000 });
  await page.getByRole("button", { name: "Abrir busca manual" }).click();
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
