/**
 * Importa i prodotti skincare dai siti ufficiali di marche coreane e giapponesi. Due modi:
 *  - negozi Shopify: catalogo pubblico /products.json (senza codici a barre);
 *  - altri siti: sitemap + dati strutturati JSON-LD di ogni pagina prodotto (spesso con codice a barre).
 * Pause tra le richieste e rispetto del robots.txt. I codici mancanti li collegano gli utenti scansionando.
 *
 *   npm run import:siti-brand                 # tutte le marche
 *   npm run import:siti-brand -- --brand anua # una sola marca (slug)
 *   opzioni: --dry (conta senza scrivere)
 *            --solo-popolarita (rivenditori: solo recensioni e voto dalla pagina elenco, senza aprire le schede)
 *
 * L'import è idempotente: aggiorna i prodotti esistenti per slug.
 */
import "dotenv/config";
import { prisma } from "../src/lib/db/prisma";
import {
  mapShopifyProduct,
  type BrandSite,
  type MappedSiteProduct,
  type ShopifyProduct,
} from "../src/lib/catalog/shopify";
import { slugify } from "../src/lib/catalog/slug";
import { findLdProduct, mapLdProduct } from "../src/lib/catalog/jsonld";
import {
  filterListLinks,
  groupPopularity,
  parseListPopularity,
  parseListPrices,
  parseYesStyleDetails,
  type Popularity,
} from "../src/lib/catalog/reseller";
import { storeName } from "../src/lib/catalog/store-name";
import { detectFragranceFree } from "../src/lib/catalog/attributes";
import yesstyleBrands from "./data/yesstyle-brands.json";

export const BRAND_SITES: BrandSite[] = [
  { nome: "COSRX", dominio: "www.cosrx.com", paese: "KR" },
  { nome: "Beauty of Joseon", dominio: "beautyofjoseon.com", paese: "KR" },
  { nome: "Anua", dominio: "anua.global", paese: "KR" },
  { nome: "SKIN1004", dominio: "skin1004.com", paese: "KR" },
  { nome: "Torriden", dominio: "torriden.us", paese: "KR" },
  { nome: "iUNIK", dominio: "iunik.com", paese: "KR" },
  { nome: "Mixsoon", dominio: "mixsoon.us", paese: "KR" },
  { nome: "Haruharu Wonder", dominio: "haruharuwonder.com", paese: "KR" },
  { nome: "AXIS-Y", dominio: "axis-y.com", paese: "KR" },
  { nome: "Medicube", dominio: "medicube.us", paese: "KR" },
  { nome: "TIRTIR", dominio: "tirtir.us", paese: "KR" },
  { nome: "Round Lab", dominio: "roundlab.com", paese: "KR" },
  { nome: "Manyo", dominio: "manyo.us", paese: "KR" },
  { nome: "d'Alba", dominio: "dalba.com", paese: "KR" },
  { nome: "Dear, Klairs", dominio: "klairs.com", paese: "KR" },
  { nome: "Missha", dominio: "misshaus.com", paese: "KR" },
  { nome: "Neogen", dominio: "neogenlab.us", paese: "KR" },
  { nome: "heimish", dominio: "heimish.us", paese: "KR" },
  { nome: "Medi-Peel", dominio: "medipeel.us", paese: "KR" },
  { nome: "celimax", dominio: "celimax.us", paese: "KR" },
  { nome: "Thank You Farmer", dominio: "thankyoufarmer.us", paese: "KR" },
  { nome: "Jumiso", dominio: "jumiso.us", paese: "KR" },
  { nome: "Tocobo", dominio: "tocobo.us", paese: "KR" },
  { nome: "Mediheal", dominio: "mediheal.com", paese: "KR" },
  { nome: "numbuzin", dominio: "numbuzinus.com", paese: "KR" },
  { nome: "DHC", dominio: "www.dhccare.com", paese: "JP" },
  { nome: "Hada Labo Tokyo", dominio: "hadalabotokyo.com", paese: "JP" },
  { nome: "SK-II", dominio: "sk-ii.com", paese: "JP" },
  { nome: "FANCL", dominio: "fancl.com", paese: "JP" },
  { nome: "Decorté", dominio: "decortecosmetics.com", paese: "JP" },
  { nome: "Holika Holika", dominio: "holikaholika.com", paese: "KR" },
  { nome: "Tonymoly", dominio: "tonymoly.us", paese: "KR" },
  { nome: "Nature Republic", dominio: "naturerepublic.us", paese: "KR" },
  { nome: "Pyunkang Yul", dominio: "pyunkangyulglobal.com", paese: "KR" },
  { nome: "It's Skin", dominio: "itsskin.us", paese: "KR" },
  { nome: "Whamisa", dominio: "whamisa.com", paese: "KR" },
  { nome: "Abib", dominio: "en.abib.com", paese: "KR" },
  { nome: "Rovectin", dominio: "rovectin.com", paese: "KR" },
  { nome: "Beplain", dominio: "beplainglobal.com", paese: "KR" },
  { nome: "Cell Fusion C", dominio: "cellfusionc.com", paese: "KR" },
  { nome: "CNP", dominio: "cnpusa.com", paese: "KR" },
  { nome: "Kaine", dominio: "kaine.com", paese: "KR" },
  { nome: "Papa Recipe", dominio: "paparecipeglobal.com", paese: "KR" },
  { nome: "Tiam", dominio: "tiamglobal.com", paese: "KR" },
  { nome: "By Wishtrend", dominio: "bywishtrend.com", paese: "KR" },
  { nome: "Sungboon Editor", dominio: "sungbooneditor.com", paese: "KR" },
  { nome: "Banobagi", dominio: "banobagiskin.com", paese: "KR" },
  { nome: "SNP", dominio: "snpbeauty.com", paese: "KR" },
  { nome: "Dr. Different", dominio: "drdifferent.us", paese: "KR" },
  { nome: "Aprilskin", dominio: "aprilskin.us", paese: "KR" },
  { nome: "Arencia", dominio: "arencia.us", paese: "KR" },
  { nome: "Cos De BAHA", dominio: "cosdebaha.com", paese: "KR" },
  { nome: "Dermafirm", dominio: "dermafirmusa.com", paese: "KR" },
  { nome: "Innisfree", dominio: "us.innisfree.com", paese: "KR" },
  { nome: "Laneige", dominio: "us.laneige.com", paese: "KR" },
  { nome: "Sekkisei", dominio: "sekkiseibeauty.com", paese: "JP" },
  { nome: "Koh Gen Do", dominio: "kohgendocosmetics.com", paese: "JP" },
  { nome: "Lululun", dominio: "lululunusa.com", paese: "JP" },
  { nome: "Sana", dominio: "sanausa.com", paese: "JP" },
  {
    nome: "Dr. Jart+",
    dominio: "drjart.com",
    paese: "KR",
    sitemap: "https://www.drjart.com/sitemap.xml",
    filtroUrl: "/product/",
  },
  {
    nome: "Coxir",
    dominio: "coxir.com",
    paese: "KR",
    sitemap: "https://coxir.com/sitemap.xml",
    filtroUrl: "/product",
  },
  // Siti con sitemap + JSON-LD (codice a barre incluso)
  {
    nome: "Shiseido",
    dominio: "www.shiseido.com",
    paese: "JP",
    sitemap: "https://www.shiseido.com/us/en/sitemap_0-product.xml",
  },
  {
    nome: "Bioré",
    dominio: "us.biore.com",
    paese: "JP",
    sitemap: "https://us.biore.com/sitemap.xml",
    filtroUrl: "/products/",
  },
  {
    nome: "Curél",
    dominio: "us.curel.com",
    paese: "JP",
    sitemap: "https://us.curel.com/sitemap.xml",
    filtroUrl: "/products/",
  },
];

/**
 * Marche con il sito solo in coreano: i nomi in inglese si prendono da rivenditori internazionali
 * su Shopify, tenendo solo i prodotti di quella marca. Fonte "rivenditore", pause più lunghe.
 */
const YS = "https://www.yesstyle.com/en";
export const RESELLER_SITES: BrandSite[] = [
  // YesStyle: pagine marca + pagine prodotto con JSON-LD (spesso con codice a barre)
  { nome: "Aestura", dominio: "www.yesstyle.com", paese: "KR", vendor: /^aestura$/i, listaUrl: `${YS}/aestura/list.html/bpt.299_bid.328926` },
  { nome: "Some By Mi", dominio: "www.yesstyle.com", paese: "KR", vendor: /^some ?by ?mi$/i, listaUrl: `${YS}/some-by-mi/list.html/bpt.299_bid.321384` },
  { nome: "Ongredients", dominio: "www.yesstyle.com", paese: "KR", vendor: /^ongredients$/i, listaUrl: `${YS}/ongredients/list.html/bpt.299_bid.327661` },
  { nome: "Esfolio", dominio: "www.yesstyle.com", paese: "KR", vendor: /^esfolio$/i, listaUrl: `${YS}/esfolio/list.html/bpt.299_bid.317576` },
  // Negozio Shopify di un rivenditore: catalogo pubblico filtrato per marca
  { nome: "Some By Mi", dominio: "bloomingkoco.com", paese: "KR", vendor: /^some ?by ?mi$/i },
  { nome: "Ongredients", dominio: "bloomingkoco.com", paese: "KR", vendor: /^ongredients$/i },
  // Altre marche di skincare coreana e giapponese vendute da YesStyle (scripts/data/yesstyle-brands.json)
  ...yesstyleBrands.map((b) => ({
    nome: b.nome,
    dominio: "www.yesstyle.com",
    paese: b.paese as "KR" | "JP",
    // La marca sulla pagina prodotto va confrontata come slug: "The History of Whoo" = the-whoo
    vendor: new RegExp(`^(${b.ys}|${slugify(b.nome)})$`, "i"),
    listaUrl: `${YS}/${b.lista}`,
  })),
];

const UA ="SoSBeautySkin/0.1 (import catalogo)";
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Domini che ci hanno risposto 429: li lasciamo riposare e li riproviamo alla fine. */
const blocked = new Set<string>();

/** Con un 429 aspettiamo un'ora e riproviamo lo stesso indirizzo, fino a 6 volte (l'import può durare la notte). */
const PAUSA_BLOCCO = 60 * 60_000;
const MAX_ATTESE = 6;
const PAGE_SIZE = 50;

async function waitBlock(chi: string, attesa: number): Promise<boolean> {
  if (attesa >= MAX_ATTESE) return false;
  console.warn(`  ${chi}: troppe richieste (429), aspetto un'ora e riprendo da qui (${attesa + 1}/${MAX_ATTESE}) ${new Date().toLocaleTimeString("it-IT")}`);
  await sleep(PAUSA_BLOCCO);
  return true;
}

async function* fetchProducts(dominio: string): AsyncGenerator<ShopifyProduct> {
  const seenHandles = new Set<string>();
  for (let page = 1; page <= 100; page++) {
    const url = `https://${dominio}/products.json?limit=${PAGE_SIZE}&page=${page}`;
    let res: Response | null = null;
    for (let attesa = 0; ; attesa++) {
      res = await fetch(url, {
        headers: { "user-agent": UA, accept: "application/json" },
        signal: AbortSignal.timeout(60_000),
      }).catch(() => null);
      if (res?.status !== 429 || !(await waitBlock(dominio, attesa))) break;
    }
    if (res?.status === 429) {
      blocked.add(dominio);
      console.warn(`  ${dominio}: troppe richieste (429), lo riprovo alla fine`);
      return;
    }
    if (!res?.ok) {
      console.warn(`  ${dominio}: HTTP ${res?.status} a pagina ${page}, mi fermo`);
      return;
    }
    const data = (await res.json()) as { products?: ShopifyProduct[] };
    if (!data.products?.length) return;
    // Alcuni negozi ignorano ?page= e ripetono gli stessi prodotti: fermati quando non ce ne sono di nuovi
    const fresh = data.products.filter((p) => p.handle && !seenHandles.has(p.handle));
    if (!fresh.length) return;
    for (const p of fresh) seenHandles.add(p.handle!);
    yield* fresh;
    if (data.products.length < PAGE_SIZE) return;
    await sleep(8000);
  }
}

const BROWSER_UA = "Mozilla/5.0 (compatible; SoSBeautySkin/0.1; import catalogo)";

/** Percorsi vietati a tutti i bot (User-agent: *) nel robots.txt del sito. */
async function disallowedPaths(origin: string): Promise<string[]> {
  const res = await fetch(`${origin}/robots.txt`, { headers: { "user-agent": BROWSER_UA } }).catch(
    () => null,
  );
  if (!res?.ok) return [];
  const rules: string[] = [];
  let forAll = false;
  for (const line of (await res.text()).split(/\r?\n/)) {
    const [k, ...v] = line.split(":");
    const key = k.trim().toLowerCase();
    const val = v.join(":").trim();
    if (key === "user-agent") forAll = val === "*";
    else if (forAll && key === "disallow" && val) rules.push(val);
  }
  return rules;
}

const locs = (xml: string) =>
  [...xml.matchAll(/<loc>\s*(?:<!\[CDATA\[)?([^<\]]+)/g)].map((m) =>
    m[1].trim().replace(/&amp;/g, "&"),
  );

/** URL delle pagine prodotto dalla sitemap (anche indice di sitemap), filtrati e ammessi dal robots.txt. */
async function sitemapUrls(site: BrandSite): Promise<string[]> {
  const origin = new URL(site.sitemap!).origin;
  const blocked = await disallowedPaths(origin);
  const urls = new Set<string>();
  const queue = [site.sitemap!];
  while (queue.length) {
    const res = await fetch(queue.shift()!, { headers: { "user-agent": BROWSER_UA } });
    if (!res.ok) continue;
    const xml = await res.text();
    if (/<sitemapindex/i.test(xml)) queue.push(...locs(xml).filter((u) => /product/i.test(u)));
    else for (const u of locs(xml)) urls.add(u);
    await sleep(1000);
  }
  // Regole robots.txt: prefisso, con * come jolly e $ come fine percorso
  const rules = blocked.map(
    (b) => new RegExp(`^${b.replace(/[.+?^{}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*")}`),
  );
  return [...urls].filter((u) => {
    const { pathname, search } = new URL(u);
    return (
      (!site.filtroUrl || u.includes(site.filtroUrl)) &&
      !rules.some((r) => r.test(pathname + search))
    );
  });
}

/** Popolarità letta dalla pagina elenco: per ogni prodotto, le pagine dei suoi formati e recensioni/voto. */
const listPopularity: { urls: string[]; pop: Popularity }[] = [];
/** Prezzo in euro di ogni pagina prodotto della lista. */
const listPrices: { url: string; prezzo: number }[] = [];

/** Link alle pagine prodotto dalla pagina elenco della marca sul sito del rivenditore. */
async function listUrls(site: BrandSite): Promise<string[]> {
  let res: Response | null = null;
  for (let attesa = 0; ; attesa++) {
    res = await fetch(site.listaUrl!, { headers: { "user-agent": BROWSER_UA } }).catch(() => null);
    if (res?.status !== 429 || !(await waitBlock(site.nome, attesa))) break;
  }
  if (!res?.ok) return [];
  const origin = new URL(site.listaUrl!).origin;
  const html = await res.text();
  const hrefs = [...html.matchAll(/href="([^"]*\/info\.html\/pid\.\d+)"/g)].map((m) => m[1]);
  // Nomi con cui la marca può comparire nell'indirizzo: il nostro e quelli del filtro sul venditore
  const names = [site.nome, ...(site.vendor?.source.replace(/^\^\(?|\)?\$$/g, "").split("|") ?? [])];
  const kept = filterListLinks(hrefs, names);
  const pids = new Set(hrefs.map((x) => x.match(/pid\.(\d+)/)![1]));
  console.log(`  ${site.nome}: ${kept.length} da aprire su ${pids.size} link (scartati altre marche, set, formati doppi)`);
  const pop = parseListPopularity(html);
  const url = (pid: string) => `${origin}/en/info.html/pid.${pid}`;
  const prices = parseListPrices(html);
  listPopularity.length = 0;
  listPrices.length = 0;
  for (const it of kept) {
    const p = groupPopularity(it.pids, pop);
    if (p) listPopularity.push({ urls: it.pids.map(url), pop: p });
    // Il prezzo è del formato preciso: va al prodotto importato da quella pagina
    for (const pid of it.pids) if (prices.has(pid)) listPrices.push({ url: url(pid), prezzo: prices.get(pid)! });
  }
  return kept.map((it) => url(it.pid));
}

/**
 * Salva recensioni e voto sul negozio nei prodotti della lista appena letta. Cerca il prodotto
 * tra le pagine di tutti i suoi formati (un import vecchio può aver aperto il formato mini).
 * Se il database non ha ancora le colonne (migrazione 0009) avvisa e va avanti senza.
 */
async function savePopularity(site: BrandSite): Promise<number> {
  let saved = 0;
  try {
    for (const { urls, pop } of listPopularity) {
      saved += await prisma.$executeRaw`
        UPDATE products SET recensioni_esterne = ${pop.recensioni}, voto_esterno = ${pop.voto}
        WHERE fonte_url = ANY(${urls}::text[])`;
    }
  } catch (e) {
    console.warn(`  ${site.nome}: popolarità non salvata (${(e as Error).message.split("\n").pop()})`);
  }
  try {
    const negozio = storeName(site.listaUrl!);
    let prezzi = 0;
    for (const { url, prezzo } of listPrices) {
      // Un'offerta per negozio e prodotto: si aggiorna il prezzo, altrimenti si crea
      const updated = await prisma.$executeRaw`
        UPDATE offers o SET prezzo = ${prezzo}, url = ${url}, aggiornato_il = now()
        FROM products p WHERE o.product_id = p.id AND p.fonte_url = ${url} AND o.negozio = ${negozio}`;
      prezzi += updated || (await prisma.$executeRaw`
        INSERT INTO offers (id, product_id, negozio, url, prezzo, aggiornato_il)
        SELECT gen_random_uuid(), p.id, ${negozio}, ${url}, ${prezzo}, now() FROM products p WHERE p.fonte_url = ${url}`);
    }
    console.log(`  ${site.nome}: prezzo salvato per ${prezzi} prodotti`);
  } catch (e) {
    console.warn(`  ${site.nome}: prezzi non salvati (${(e as Error).message.split("\n").pop()})`);
  }
  return saved;
}

/** Legge ogni pagina prodotto con calma e ne estrae il Product JSON-LD. */
async function* fetchLdProducts(site: BrandSite): AsyncGenerator<MappedSiteProduct | null> {
  const urls = site.listaUrl ? await listUrls(site) : await sitemapUrls(site);
  console.log(`  ${site.nome}: ${urls.length} pagine prodotto`);
  let failures = 0;
  for (const [i, url] of urls.entries()) {
    if (i && i % 20 === 0) console.log(`  … ${i}/${urls.length}`);
    let html: string | null = null;
    for (let attesa = 0; ; attesa++) {
      // Tempo massimo per pagina: un sito che non risponde non deve bloccare l'import
      const res = await fetch(url, {
        headers: { "user-agent": BROWSER_UA, accept: "text/html" },
        signal: AbortSignal.timeout(30_000),
      }).catch(() => null);
      if (res?.ok) html = await res.text().catch(() => null);
      if (res?.status !== 429) break;
      if (!(await waitBlock(site.nome, attesa))) {
        blocked.add(site.dominio);
        return;
      }
    }
    if (html) {
      failures = 0;
      const ld = findLdProduct(html);
      const m = ld ? mapLdProduct(ld, url, site) : null;
      if (m && /yesstyle\.com/.test(url)) {
        // Benefici, modo d'uso e ingredienti sono nelle sezioni della pagina, non nel JSON-LD
        const d = parseYesStyleDetails(html);
        m.descrizione = d.descrizione;
        if (!m.ingredienti && d.ingredienti) {
          m.ingredienti = d.ingredienti;
          m.senzaProfumo = detectFragranceFree(d.ingredienti);
        }
      }
      yield m;
    } else {
      yield null;
      // Molte pagine di fila non raggiungibili: il sito ci sta bloccando, meglio fermarsi
      if (++failures >= 5) {
        console.warn(`  ${site.nome}: ${failures} pagine di fila non raggiungibili, mi fermo`);
        return;
      }
    }
    await sleep(site.vendor ? 6000 : 1500); // con i rivenditori ancora più piano
  }
}

async function upsert(m: MappedSiteProduct, brandId: string, fonte: "sito_brand" | "rivenditore") {
  // Codice a barre già in catalogo (es. da Open Beauty Facts): completa quel prodotto invece di duplicarlo
  if (m.ean) {
    const existing = await prisma.product.findUnique({ where: { ean: m.ean } });
    if (existing) {
      await prisma.product.update({
        where: { id: existing.id },
        data: {
          fonteUrl: existing.fonteUrl ?? m.fonteUrl,
          immagineUrl: existing.immagineUrl ?? m.immagineUrl,
          ingredienti: existing.ingredienti ?? m.ingredienti,
          descrizione: existing.descrizione ?? m.descrizione ?? null,
          brandId: existing.brandId ?? brandId,
        },
      });
      return;
    }
  }
  const data = {
    nome: m.nome,
    brandId,
    categoria: m.categoria,
    immagineUrl: m.immagineUrl,
    tags: m.tags,
    searchText: m.searchText,
    fonteUrl: m.fonteUrl,
    // Non sovrascrivere ingredienti già noti con un valore vuoto
    ...(m.ingredienti ? { ingredienti: m.ingredienti, senzaProfumo: m.senzaProfumo } : {}),
    ...(m.descrizione ? { descrizione: m.descrizione } : {}),
  };
  const current = await prisma.product.findUnique({
    where: { slug: m.slug },
    select: { ean: true },
  });
  // Stessa pagina già importata con un nome diverso (es. prima della pulizia dei nomi):
  // aggiorna quella riga e tieni il suo slug, così i link già condivisi continuano a funzionare
  if (!current && m.fonteUrl) {
    const same = await prisma.product.findFirst({
      where: { fonteUrl: m.fonteUrl },
      select: { id: true, ean: true },
    });
    if (same) {
      await prisma.product.update({ where: { id: same.id }, data: { ...data, ean: same.ean ?? m.ean ?? null } });
      return;
    }
  }
  const ean = current?.ean ?? m.ean ?? null;
  await prisma.product.upsert({
    where: { slug: m.slug },
    update: { ...data, ean },
    create: { ...data, ean, slug: m.slug, fonte, stato: "approvata" },
  });
}

async function main() {
  const args = process.argv.slice(2);
  const only = args.includes("--brand") ? args[args.indexOf("--brand") + 1] : undefined;
  const dry = args.includes("--dry");
  let totale = 0;
  // Solo popolarità: una pagina elenco per marca, senza aprire le schede (per i prodotti già importati)
  if (args.includes("--solo-popolarita")) {
    for (const site of RESELLER_SITES) {
      if (!site.listaUrl || (only && slugify(site.nome) !== only)) continue;
      await listUrls(site);
      const n = dry ? listPopularity.length : await savePopularity(site);
      console.log(`${site.nome}: popolarità ${dry ? "letta" : "salvata"} per ${n} prodotti`);
      totale += n;
      await sleep(4000);
    }
    console.log(`Fatto: popolarità per ${totale} prodotti.`);
    return;
  }
  const importSite = async (site: BrandSite) => {
    const seen = new Map<string, MappedSiteProduct>();
    let letti = 0;
    const source = site.sitemap || site.listaUrl
      ? fetchLdProducts(site)
      : (async function* () {
          for await (const p of fetchProducts(site.dominio)) yield mapShopifyProduct(p, site);
        })();
    for await (const m of source) {
      letti++;
      // Lo stesso prodotto compare più volte (versioni EU/UK, promo): tieni il primo
      if (m && !seen.has(m.slug)) seen.set(m.slug, m);
    }
    const conCodice = [...seen.values()].filter((m) => m.ean).length;
    console.log(
      `${site.nome}: ${seen.size} prodotti su ${letti} letti${conCodice ? ` (${conCodice} con codice a barre)` : ""}`,
    );
    if (!dry && seen.size) {
      const slug = slugify(site.nome);
      // Con un rivenditore il sito ufficiale della marca resta quello che c'era
      const sito = site.vendor ? {} : { sitoUfficiale: `https://${site.dominio}` };
      const brand = await prisma.brand.upsert({
        where: { slug },
        update: { paese: site.paese, ...sito },
        create: { nome: site.nome, slug, paese: site.paese, ...sito },
      });
      const fonte = site.vendor ? "rivenditore" : "sito_brand";
      // Un prodotto in conflitto (stessa pagina già legata a un'altra riga) non blocca gli altri
      let saltati = 0;
      for (const m of seen.values()) {
        try {
          await upsert(m, brand.id, fonte);
        } catch (e) {
          saltati++;
          console.warn(`  saltato ${m.slug}: ${(e as Error).message.split("\n").pop()}`);
        }
      }
      if (saltati) console.warn(`  ${site.nome}: ${saltati} prodotti saltati per conflitti`);
      if (site.listaUrl) console.log(`  ${site.nome}: popolarità salvata per ${await savePopularity(site)} prodotti`);
    }
    totale += seen.size;
    await sleep(site.vendor ? 30_000 : 20_000);
  };
  const deferred: BrandSite[] = [];
  // --da <marca>: riparte da quella marca (per riprendere un import interrotto)
  const from = args.includes("--da") ? args[args.indexOf("--da") + 1] : undefined;
  let started = !from;
  // --solo-marche: solo i siti ufficiali, senza rivenditori (YesStyle si può importare in parallelo)
  const sites = args.includes("--solo-marche") ? BRAND_SITES : [...BRAND_SITES, ...RESELLER_SITES];
  for (const site of sites) {
    if (only && slugify(site.nome) !== only) continue;
    if (!started && slugify(site.nome) !== from) continue;
    started = true;
    if (blocked.has(site.dominio)) {
      deferred.push(site);
      continue;
    }
    await importSite(site);
    if (blocked.has(site.dominio)) deferred.push(site);
  }
  // Giro finale sui siti che ci avevano bloccati, dopo una pausa
  if (deferred.length) {
    console.log(`Riprovo ${deferred.length} siti bloccati fra 15 minuti: ${deferred.map((s) => s.nome).join(", ")}`);
    await sleep(15 * 60_000);
    blocked.clear();
    for (const site of deferred) {
      if (blocked.has(site.dominio)) {
        console.warn(`  ${site.nome}: ancora bloccato, salto`);
        continue;
      }
      await importSite(site);
    }
  }
  console.log(`Fatto: ${totale} prodotti ${dry ? "da importare" : "importati"}.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
