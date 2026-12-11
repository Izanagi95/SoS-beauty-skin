import { expect, test } from "@playwright/test";

/** Sito in inglese sotto /en: testi, link e scelta della lingua. */
test("inglese: home, ricerca e scheda prodotto in inglese, link che restano in /en", async ({ page }) => {
  await page.goto("/en");
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(page.getByRole("link", { name: "Search" }).first()).toBeVisible();

  await page.goto("/en/cerca");
  const href = await page.locator('a[href^="/en/prodotto/"]').first().getAttribute("href");
  expect(href).toBeTruthy();
  await page.goto(href!);
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(page.getByRole("heading", { name: /^Reviews/ })).toBeVisible();
  // Nessun link interno che torni all'italiano per sbaglio
  const interni = await page.locator('main a[href^="/prodotto/"], main a[href^="/cerca"]').count();
  expect(interni).toBe(0);
});

test("selettore lingua: passa all'italiano sulla stessa pagina e lo ricorda", async ({ page }) => {
  await page.goto("/en/come-funziona");
  await page.getByRole("button", { name: "Italiano" }).click();
  await expect(page).toHaveURL(/\/come-funziona$/);
  await expect(page.locator("html")).toHaveAttribute("lang", "it");
});

test.describe("browser in inglese", () => {
  test.use({ locale: "en-GB" });
  test("la prima visita alla home apre /en, ma non se si è scelto l'italiano", async ({ page, context }) => {
    await page.goto("/");
    await expect(page).toHaveURL(/\/en$/);
    await context.addCookies([{ name: "lang", value: "it", url: page.url() }]);
    await page.goto("/");
    await expect(page).toHaveURL(/\/$/);
  });
});

test("/it/... porta all'indirizzo italiano senza prefisso", async ({ page }) => {
  await page.goto("/it/come-funziona");
  await expect(page).toHaveURL(/\/come-funziona$/);
});
