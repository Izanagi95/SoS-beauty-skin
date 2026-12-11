import { expect, test, type Page } from "@playwright/test";
import path from "node:path";
import { Client } from "pg";

/**
 * Flussi principali. Richiedono: database locale con catalogo importato e login di sviluppo
 * (Supabase non configurato) con ADMIN_EMAILS=admin@test.local.
 */
const here = path.resolve("tests/e2e");
const receipt = path.join(here, "fixtures", "scontrino.png");

async function login(page: Page, email: string, next = "/") {
  await page.goto(`/accedi?next=${encodeURIComponent(next)}`);
  await page.getByLabel("Email").fill(email);
  await page.getByRole("button", { name: "Continua con email" }).click();
  await page.waitForURL((u) => !u.pathname.startsWith("/accedi"));
}

async function firstProductPath(page: Page): Promise<string> {
  await page.goto("/cerca");
  const href = await page.locator('a[href^="/prodotto/"]').first().getAttribute("href");
  expect(href).toBeTruthy();
  return href!;
}

test("ricerca con autocompletamento → scheda prodotto", async ({ page }) => {
  await page.goto("/");
  const box = page.getByRole("combobox");
  await box.fill("crem");
  const option = page.getByRole("option").first();
  await expect(option).toBeVisible();
  await option.click();
  await expect(page).toHaveURL(/\/prodotto\//);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.getByRole("heading", { name: /^Recensioni/ })).toBeVisible();
});

test("foto ingrandibile dalla lista senza lasciarla; indietro chiude la foto", async ({ page }) => {
  await page.goto("/cerca");
  await page.locator('a[href^="/prodotto/"]').first().waitFor();
  await page.evaluate(() => window.scrollTo(0, 300));
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
  const scrollBefore = await page.evaluate(() => window.scrollY);
  const zoom = page.getByRole("button", { name: /Ingrandisci la foto/ }).first();
  await zoom.click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  await expect(page).toHaveURL(/\/cerca/);
  // Doppio clic ingrandisce, Esc no: il tasto indietro chiude la foto e la lista resta dov'era
  await dialog.locator("img").dblclick();
  await expect(dialog.getByText(/Trascina per spostarti/)).toBeVisible();
  await page.goBack();
  await expect(dialog).toBeHidden();
  await expect(page).toHaveURL(/\/cerca/);
  expect(Math.abs((await page.evaluate(() => window.scrollY)) - scrollBefore)).toBeLessThan(5);
  // Di nuovo, chiusa con la X: non resta una voce in più nella cronologia
  await zoom.click();
  await page.getByRole("button", { name: "Chiudi" }).click();
  await expect(dialog).toBeHidden();
  await page.goBack();
  await expect(page).not.toHaveURL(/\/cerca/);
});

test("di tendenza: classifica per recensioni sui negozi, filtrabile per categoria", async ({ page }) => {
  await page.goto("/tendenze");
  await expect(page.getByRole("heading", { level: 1, name: "Di tendenza" })).toBeVisible();
  // Il dato è del negozio e lo diciamo
  await expect(page.getByText(/recensioni su \S+/).first()).toBeVisible();
  await expect(page.getByLabel("Posizione 1", { exact: true })).toBeVisible();
  await page.getByRole("navigation", { name: "Categoria" }).getByRole("link", { name: "Creme e idratanti" }).click();
  await expect(page).toHaveURL(/categoria=creme/);
  await expect(page.getByText(/recensioni su \S+|Ancora niente qui/).first()).toBeVisible();
  // In home la stessa classifica, con il link alla pagina
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Di tendenza" })).toBeVisible();
  await page.getByRole("link", { name: /Vedi la classifica/ }).click();
  await expect(page).toHaveURL(/\/tendenze$/);
});

test("filtri della ricerca", async ({ page }) => {
  await page.goto("/cerca?senzaProfumo=1&ordina=voto");
  await expect(page.getByText(/risultati|Nessun prodotto/)).toBeVisible();
});

test("scansione: codice inserito a mano non presente → invito ad aggiungerlo", async ({ page }) => {
  await page.goto("/scansiona");
  await page.getByLabel("Codice a barre").fill("4006381333931");
  await page.getByRole("button", { name: "Cerca", exact: true }).click();
  await expect(page.getByRole("link", { name: "Aggiungilo con 2 foto" })).toBeVisible({
    timeout: 10_000,
  });
});

test("scansione: codice sconosciuto collegato a un prodotto del catalogo senza codice", async ({
  page,
}) => {
  // Prodotto come quelli importati dai siti brand: in catalogo ma senza codice a barre
  const db = new Client({
    connectionString:
      process.env.DATABASE_URL ?? "postgresql://postgres:postgres@localhost:54329/postgres",
  });
  await db.connect();
  const slug = "e2e-link-zzqx-serum";
  const ean = "4006381333948";
  await db.query(`DELETE FROM products WHERE slug = $1 OR ean = $2`, [slug, ean]);
  await db.query(
    `INSERT INTO products (id, nome, slug, search_text, fonte, stato) VALUES (gen_random_uuid(), 'Zzqx Glow Serum', $1, 'zzqx glow serum', 'sito_brand', 'approvata')`,
    [slug],
  );
  try {
    await login(page, "linker@test.local", "/scansiona");
    await page.getByLabel("Codice a barre").fill(ean);
    await page.getByRole("button", { name: "Cerca", exact: true }).click();
    await page.getByLabel("È già nel catalogo con un altro nome?").fill("zzqx glow");
    await page.getByRole("button", { name: /Zzqx Glow Serum/ }).click();
    // Tocco sbagliato? Si può tornare alla lista senza aver collegato niente
    await page.getByRole("button", { name: "No, torna alla lista" }).click();
    await page.getByRole("button", { name: /Zzqx Glow Serum/ }).click();
    await page.getByRole("button", { name: "Sì, è questo" }).click();
    await page.waitForURL(`**/prodotto/${slug}`);
    await expect(page.getByText(`EAN ${ean}`)).toBeVisible();
  } finally {
    await db.query(`DELETE FROM products WHERE slug = $1`, [slug]);
    await db.end();
  }
});

/** Disegna nel browser un codice EAN-13 (barre nere su bianco) e lo restituisce come PNG. */
async function ean13Png(page: Page, ean: string): Promise<Buffer> {
  const dataUrl = await page.evaluate((code) => {
    const L = [
      "0001101",
      "0011001",
      "0010011",
      "0111101",
      "0100011",
      "0110001",
      "0101111",
      "0111011",
      "0110111",
      "0001011",
    ];
    const G = L.map((p) =>
      [...p]
        .reverse()
        .map((b) => (b === "1" ? "0" : "1"))
        .join(""),
    );
    const R = L.map((p) => [...p].map((b) => (b === "1" ? "0" : "1")).join(""));
    const PARITY = [
      "LLLLLL",
      "LLGLGG",
      "LLGGLG",
      "LLGGGL",
      "LGLLGG",
      "LGGLLG",
      "LGGGLL",
      "LGLGLG",
      "LGLGGL",
      "LGGLGL",
    ];
    const d = [...code].map(Number);
    let bits = "101";
    for (let i = 1; i <= 6; i++) bits += (PARITY[d[0]][i - 1] === "L" ? L : G)[d[i]];
    bits += "01010";
    for (let i = 7; i <= 12; i++) bits += R[d[i]];
    bits += "101";
    const w = 4;
    const canvas = document.createElement("canvas");
    canvas.width = (bits.length + 22) * w;
    canvas.height = 240;
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "#000";
    [...bits].forEach((b, i) => b === "1" && ctx.fillRect((i + 11) * w, 20, w, 200));
    return canvas.toDataURL("image/png");
  }, ean);
  return Buffer.from(dataUrl.split(",")[1], "base64");
}

test("scansione: foto dalla galleria con il codice a barre → scheda prodotto", async ({ page }) => {
  const db = new Client({
    connectionString:
      process.env.DATABASE_URL ?? "postgresql://postgres:postgres@localhost:54329/postgres",
  });
  await db.connect();
  const { rows } = await db.query(
    `SELECT slug, ean FROM products WHERE stato = 'approvata' AND ean ~ '^[0-9]{13}$' LIMIT 1`,
  );
  await db.end();
  test.skip(!rows.length, "serve un prodotto con EAN-13 nel catalogo locale");
  const { slug, ean } = rows[0] as { slug: string; ean: string };

  await page.goto("/scansiona");
  const png = await ean13Png(page, ean);
  // Secondo campo file: "Dalla galleria" (senza capture, più foto ammesse)
  const gallery = page.locator('input[type="file"][multiple]');
  await gallery.setInputFiles({ name: "codice.png", mimeType: "image/png", buffer: png });
  await page.waitForURL(`**/prodotto/${slug}`, { timeout: 20_000 });
});

test("scansione: foto con solo le cifre del codice (barre illeggibili) → scheda prodotto", async ({
  page,
}) => {
  test.setTimeout(120_000); // senza IA il browser scarica il modello OCR
  const db = new Client({
    connectionString:
      process.env.DATABASE_URL ?? "postgresql://postgres:postgres@localhost:54329/postgres",
  });
  await db.connect();
  const { rows } = await db.query(
    `SELECT slug, ean FROM products WHERE stato = 'approvata' AND ean ~ '^[0-9]{13}$' LIMIT 1`,
  );
  await db.end();
  test.skip(!rows.length, "serve un prodotto con EAN-13 nel catalogo locale");
  const { slug, ean } = rows[0] as { slug: string; ean: string };

  await page.goto("/scansiona");
  // Cifre stampate come sotto un codice a barre: "8 809598 450103"
  const printed = `${ean[0]} ${ean.slice(1, 7)} ${ean.slice(7)}`;
  const png = await page.evaluate((text) => {
    const canvas = document.createElement("canvas");
    canvas.width = 900;
    canvas.height = 260;
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, 900, 260);
    ctx.fillStyle = "#000";
    ctx.font = "bold 72px monospace";
    ctx.fillText(text, 60, 150);
    return canvas.toDataURL("image/png").split(",")[1];
  }, printed);
  await page
    .locator('input[type="file"][multiple]')
    .setInputFiles({
      name: "cifre.png",
      mimeType: "image/png",
      buffer: Buffer.from(png, "base64"),
    });
  await page.waitForURL(`**/prodotto/${slug}`, { timeout: 90_000 });
});

test("scansione: codice non valido", async ({ page }) => {
  await page.goto("/scansiona");
  await page.getByLabel("Codice a barre").fill("123");
  await page.getByRole("button", { name: "Cerca", exact: true }).click();
  await expect(page.getByText("Codice non valido")).toBeVisible();
});

test("riconoscimento dall'etichetta: foto di una confezione → prodotto proposto", async ({
  page,
}) => {
  test.setTimeout(120_000); // la prima volta il browser scarica il modello OCR
  const productPath = await firstProductPath(page);
  await page.goto(productPath);
  const nome = (await page.getByRole("heading", { level: 1 }).textContent())!.trim();

  // "Foto" di un'etichetta: testo del prodotto con rumore tipico (formato, ingredienti)
  await page.setViewportSize({ width: 800, height: 500 });
  await page.setContent(`<body style="margin:0;background:#f4efe9;font-family:Arial">
    <div style="padding:60px;transform:rotate(-2deg)">
      <p style="font-size:44px;font-weight:bold;margin:0">${nome}</p>
      <p style="font-size:22px">50 ml · Ingredients: aqua, glycerin</p></div></body>`);
  const label = await page.screenshot({ type: "jpeg" });

  await page.goto("/scansiona");
  await page
    .locator('input[type="file"][multiple]')
    .setInputFiles({ name: "etichetta.jpg", mimeType: "image/jpeg", buffer: label });
  const proposta = page.locator(`a[href="${productPath}"]`, { hasText: nome });
  await expect(proposta.first()).toBeVisible({ timeout: 90_000 });
  await proposta.first().click();
  await expect(page).toHaveURL(productPath);

  // Prodotto sbagliato? Tornando indietro la lista dei risultati è ancora lì, senza rifare la scansione
  await page.goBack();
  await expect(page).toHaveURL("/scansiona");
  await expect(proposta.first()).toBeVisible();
});

test("le pagine protette chiedono l'accesso", async ({ page }) => {
  await page.goto("/profilo");
  await expect(page).toHaveURL(/\/accedi\?next=%2Fprofilo/);
});

test("recensione con scontrino → moderazione admin → pubblicata e verificata", async ({
  browser,
}) => {
  const userCtx = await browser.newContext();
  const user = await userCtx.newPage();
  const productPath = await firstProductPath(user);
  const email = `utente-${Date.now()}@test.local`;
  const testo = `Recensione e2e ${Date.now()}: la uso da due mesi la sera, assorbe bene e non irrita la pelle.`;

  await login(user, email, `${productPath}/recensisci`);
  await expect(user.getByRole("heading", { name: /recensione/ })).toBeVisible();
  await user.getByRole("radio", { name: "4 stelle" }).click();
  await user.getByLabel("La tua esperienza").fill(testo);
  await user.getByLabel("Da quanti mesi lo usi?").fill("2");
  await user.getByLabel(/Scontrino/).setInputFiles(receipt);
  await user.getByRole("button", { name: "Invia recensione" }).click();
  await expect(user).toHaveURL(/\/profilo\?inviata=1/);
  await expect(user.getByText("In moderazione").first()).toBeVisible();

  const adminCtx = await browser.newContext();
  const admin = await adminCtx.newPage();
  await login(admin, "admin@test.local", "/admin");
  await expect(admin.getByRole("heading", { name: "Moderazione" })).toBeVisible();

  const card = admin.locator("li", { hasText: testo });
  await card.getByRole("button", { name: "Approva" }).click();
  await expect(admin.locator("li", { hasText: testo })).toHaveCount(0);

  await admin.goto("/admin?tab=scontrini");
  const rc = admin.locator("li", { hasText: testo });
  await expect(rc).toBeVisible();
  await rc.getByRole("button", { name: "Approva" }).click();
  // Attende la fine della moderazione (lo scontrino esce dalla coda)
  await expect(admin.locator("li", { hasText: testo })).toHaveCount(0);

  await user.goto(productPath);
  const published = user.locator("li", { hasText: testo });
  await expect(published).toBeVisible();
  await expect(published.getByText("Acquisto verificato", { exact: true })).toBeVisible();

  await userCtx.close();
  await adminCtx.close();
});

test("recensione: un errore non cancella il testo e la bozza sopravvive alla chiusura della pagina", async ({
  page,
}) => {
  const productPath = await firstProductPath(page);
  await login(page, `bozza-${Date.now()}@test.local`, `${productPath}/recensisci`);
  await page.getByRole("radio", { name: "3 stelle" }).click();
  await page.getByLabel("La tua esperienza").fill("Troppo corta");
  await page.getByLabel("Pro (facoltativo)").fill("Profumo leggero");
  await page.getByRole("button", { name: "Invia recensione" }).click();

  // Il server rifiuta il testo corto: quello scritto resta dov'era
  await expect(page.getByText(/almeno|caratteri/i).last()).toBeVisible();
  await expect(page.getByLabel("La tua esperienza")).toHaveValue("Troppo corta");
  await expect(page.getByLabel("Pro (facoltativo)")).toHaveValue("Profumo leggero");

  // Pagina chiusa per errore: riaprendola si ritrova la bozza, voto compreso
  page.on("dialog", (d) => d.accept()); // avviso "vuoi davvero uscire?"
  await page.reload();
  await expect(page.getByText("Abbiamo ritrovato la bozza")).toBeVisible();
  await expect(page.getByLabel("La tua esperienza")).toHaveValue("Troppo corta");
  await expect(page.getByRole("radio", { name: "3 stelle" })).toHaveAttribute("aria-checked", "true");
});

test("gli scontrini non sono accessibili ad altri utenti", async ({ page, request }) => {
  expect((await request.get("/api/files/scontrini/qualcosa/x.png")).status()).toBe(401);
  await login(page, `altro-${Date.now()}@test.local`);
  const res = await page.request.get("/api/files/scontrini/qualcosa/x.png");
  expect(res.status()).toBe(403);
});

test("sicurezza: nessun open redirect dopo il login", async ({ page }) => {
  await login(page, `redir-${Date.now()}@test.local`, "/\\evil.example");
  expect(new URL(page.url()).host).toBe("localhost:3100");
  await page.goto("/accedi?next=//evil.example");
  expect(new URL(page.url()).host).toBe("localhost:3100");
});

test("sicurezza: un file HTML spacciato per immagine viene rifiutato", async ({ page }) => {
  const productPath = await firstProductPath(page);
  await login(page, `upload-${Date.now()}@test.local`, `${productPath}/recensisci`);
  await page.getByRole("radio", { name: "3 stelle" }).click();
  await page
    .getByLabel("La tua esperienza")
    .fill("Testo di prova abbastanza lungo per superare la validazione minima.");
  await page.getByLabel(/Scontrino/).setInputFiles({
    name: "scontrino.png",
    mimeType: "image/png",
    buffer: Buffer.from("<html><script>alert(1)</script></html>"),
  });
  await page.getByRole("button", { name: "Invia recensione" }).click();
  await expect(page.getByText("Il file non è un'immagine valida")).toBeVisible();
});

test("sicurezza: header HTTP e nomi pubblici non derivati dall'email", async ({
  page,
  request,
}) => {
  const res = await request.get("/come-funziona");
  expect(res.headers()["x-frame-options"]).toBe("DENY");
  expect(res.headers()["x-content-type-options"]).toBe("nosniff");
  expect(res.headers()["x-powered-by"]).toBeUndefined();

  await login(page, `mario.rossi.${Date.now()}@test.local`, "/profilo");
  await expect(page.getByRole("heading", { name: /Ciao Utente [0-9A-F]{5}/ })).toBeVisible();
  await expect(page.getByRole("heading", { name: /mario/ })).toHaveCount(0);
});

test("privacy: export dei dati ed eliminazione dell'account", async ({ page }) => {
  const productPath = await firstProductPath(page);
  const email = `gdpr-${Date.now()}@test.local`;
  const testo = `Recensione GDPR ${Date.now()}: da eliminare insieme all'account, testo abbastanza lungo.`;
  await login(page, email, `${productPath}/recensisci`);
  await page.getByRole("radio", { name: "5 stelle" }).click();
  await page.getByLabel("La tua esperienza").fill(testo);
  await page.getByLabel(/Scontrino/).setInputFiles(receipt);
  await page.getByRole("button", { name: "Invia recensione" }).click();
  await expect(page).toHaveURL(/\/profilo/);

  const exp = await page.request.get("/api/account/export");
  expect(exp.headers()["content-disposition"]).toContain("attachment");
  const data = await exp.json();
  expect(data.profilo.email).toBe(email);
  expect(data.recensioni[0].testo).toBe(testo);

  await page.getByRole("button", { name: "Elimina account" }).click();
  await page.getByLabel(/per confermare/).fill("sbagliato");
  await page.getByRole("button", { name: "Elimina definitivamente" }).click();
  await expect(page.getByText("Scrivi ELIMINA per confermare.")).toBeVisible();

  await page.getByLabel(/per confermare/).fill("ELIMINA");
  await page.getByRole("button", { name: "Elimina definitivamente" }).click();
  // Dopo l'eliminazione la home si ricalcola (classifiche aggiornate): può volerci qualche secondo
  await expect(page.getByText("tutti i tuoi dati sono stati eliminati")).toBeVisible({ timeout: 20_000 });

  // Sessione chiusa e dati non più presenti
  expect((await page.request.get("/api/account/export")).status()).toBe(401);
  await page.goto("/admin?tab=recensioni");
  await expect(page).toHaveURL(/\/accedi/);
});

test("utente normale non accede all'admin", async ({ page }) => {
  await login(page, `curioso-${Date.now()}@test.local`, "/admin");
  await expect(page).toHaveURL("/");
});

test("SEO: sitemap, robots e manifest", async ({ request }) => {
  expect((await request.get("/sitemap.xml")).ok()).toBe(true);
  expect(await (await request.get("/robots.txt")).text()).toContain("Sitemap:");
  expect((await (await request.get("/manifest.webmanifest")).json()).name).toBe("SoS Beauty Skin");
});

test("dove comprarlo: solo link al prodotto esatto, niente ricerche generiche", async ({ page, request }) => {
  const productPath = await firstProductPath(page);
  await page.goto(productPath);
  await expect(page.getByRole("heading", { name: "Dove comprarlo" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Douglas" })).toHaveCount(0);
  for (const link of await page.locator('a[href^="/vai/"]').all()) {
    const res = await request.get((await link.getAttribute("href"))!, { maxRedirects: 0 });
    expect(res.status()).toBe(302);
    expect(res.headers().location).not.toMatch(/search|ricerca|list\.html\?q=/);
  }
  const id = productPath.split("/").pop();
  const bad = await request.get(`/vai/${id}?negozio=aliexpress`, { maxRedirects: 0 });
  expect(bad.status()).toBeGreaterThanOrEqual(400);
});

test("preferiti e tipo di pelle nel profilo", async ({ page }) => {
  const productPath = await firstProductPath(page);
  await page.goto(productPath);
  // Senza accesso il cuore porta al login
  await page.getByRole("button", { name: "Salva" }).click();
  await expect(page).toHaveURL(/\/accedi/);

  await login(page, `pref-${Date.now()}@test.local`, productPath);
  const salva = page.getByRole("button", { name: "Salva" });
  await salva.click();
  await expect(page.getByRole("button", { name: "Salvato" })).toHaveAttribute("aria-pressed", "true");
  const nome = await page.getByRole("heading", { level: 1 }).textContent();

  await page.goto("/profilo");
  await expect(page.getByRole("region", { name: "I miei preferiti" }).getByText(nome!.trim())).toBeVisible();

  await page.getByRole("button", { name: "Pelle secca" }).click();
  await expect(page.getByRole("button", { name: "Pelle secca" })).toHaveAttribute("aria-pressed", "true");
  await page.goto("/cerca");
  await expect(page.getByRole("link", { name: "Pelle secca" })).toHaveAttribute("aria-current", "true");
  await expect(page.getByText("Filtrato per il tipo di pelle del tuo")).toBeVisible();
  await page.getByRole("link", { name: "Tutte le pelli" }).click();
  await expect(page.getByRole("link", { name: "Tutte le pelli" })).toHaveAttribute("aria-current", "true");
});

test("recensione veloce: una stella nella scheda apre il modulo con il voto scelto, il testo è facoltativo", async ({
  page,
}) => {
  const productPath = await firstProductPath(page);
  await login(page, `veloce-${Date.now()}@test.local`, productPath);
  await page.getByRole("link", { name: "Dai 4 stelle" }).click();
  await expect(page.getByRole("radio", { name: "4 stelle" })).toHaveAttribute("aria-checked", "true");
  await page.getByText("Sì", { exact: true }).click();
  await page.getByRole("button", { name: "Invia recensione" }).click();
  await expect(page).toHaveURL(/\/profilo/);
});

test("filtro per problema della pelle", async ({ page }) => {
  await page.goto("/cerca");
  await page.getByRole("navigation", { name: "Problema della pelle" }).getByRole("link", { name: "Acne e imperfezioni" }).click();
  await expect(page).toHaveURL(/problema=acne/);
  await expect(page.getByRole("link", { name: "Acne e imperfezioni" })).toHaveAttribute("aria-current", "true");
});
