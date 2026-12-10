import { expect, test } from "@playwright/test";

test("a página inicial carrega em tela estreita mesmo com o banco indisponível", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const response = await page.goto("/");

  expect(response?.status()).toBe(200);
  await expect(page.getByRole("heading", { level: 1, name: "RecomenDrive" })).toBeVisible();
});

test("o health sinaliza indisponibilidade com resposta pública e sem cache", async ({ page }) => {
  const response = await page.goto("/api/health");

  expect(response?.status()).toBe(503);
  expect(await response?.headerValue("cache-control")).toBe("no-store");
  expect(await response?.json()).toEqual({ status: "unavailable" });
});
