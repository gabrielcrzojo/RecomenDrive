import { expect, test } from "@playwright/test";

test("a página inicial mantém o conteúdo visível e sem rolagem horizontal em tela estreita", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const response = await page.goto("/");

  expect(response?.status()).toBe(200);
  await expect(page.getByRole("heading", { level: 1, name: "RecomenDrive" })).toBeVisible();
  const hasHorizontalOverflow = await page.evaluate(() => {
    const viewport = document.documentElement;
    return viewport.scrollWidth > viewport.clientWidth;
  });
  expect(hasHorizontalOverflow).toBe(false);
});
