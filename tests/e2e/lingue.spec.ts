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

test("recensione tradotta: in inglese la traduzione, con il testo originale a un tocco", async ({ page }) => {
  const { Client } = await import("pg");
  const db = new Client({
    connectionString: process.env.DATABASE_URL ?? "postgresql://postgres:postgres@localhost:54329/postgres",
  });
  await db.connect();
  const testo = `Recensione tradotta e2e ${Date.now()}: idrata bene e non unge.`;
  const inglese = `Translated review e2e: hydrates well and is not greasy.`;
  // Prodotto a caso: una scheda già visitata sarebbe in cache senza la recensione appena inserita
  const { rows } = await db.query(`SELECT p.id, p.slug FROM products p WHERE p.stato = 'approvata' ORDER BY random() LIMIT 1`);
  const { rows: u } = await db.query(`SELECT user_id FROM profiles LIMIT 1`);
  await db.query(`DELETE FROM reviews WHERE product_id = $1 AND user_id = $2`, [rows[0].id, u[0].user_id]);
  await db.query(
    `INSERT INTO reviews (id, product_id, user_id, voto, testo, stato, lingua, traduzioni)
     VALUES (gen_random_uuid(), $1, $2, 5, $3, 'approvata', 'it', $4)`,
    [rows[0].id, u[0].user_id, testo, JSON.stringify({ en: { testo: inglese, pro: null, contro: null } })],
  );
  try {
    await page.goto(`/en/prodotto/${rows[0].slug}`);
    await expect(page.getByText(inglese)).toBeVisible();
    await page.getByRole("button", { name: "Show original" }).click();
    await expect(page.getByText(testo)).toBeVisible();
    // In italiano si vede direttamente l'originale, senza avviso di traduzione
    await page.goto(`/prodotto/${rows[0].slug}`);
    await expect(page.getByText(testo)).toBeVisible();
    await expect(page.getByRole("button", { name: "Mostra originale" })).toHaveCount(0);
  } finally {
    await db.query(`DELETE FROM reviews WHERE testo = $1`, [testo]);
    await db.end();
  }
});

test("manifest dell'app nella lingua della pagina", async ({ page, request }) => {
  await page.goto("/en");
  await expect(page.locator('link[rel="manifest"]')).toHaveAttribute("href", "/manifest-en.webmanifest");
  const en = await (await request.get("/manifest-en.webmanifest")).json();
  expect(en.shortcuts[0]).toEqual({ name: "Scan", url: "/en/scansiona" });
  const it = await (await request.get("/manifest.webmanifest")).json();
  expect(it.shortcuts[0].name).toBe("Scansiona");
});
