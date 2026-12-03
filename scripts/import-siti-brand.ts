/**
 * Importa i prodotti skincare dai negozi ufficiali (Shopify) di marche coreane e giapponesi.
 * Usa il catalogo pubblico /products.json, con pause tra le richieste.
 * I siti non pubblicano i codici a barre: li collegano gli utenti quando scansionano.
 *
 *   npm run import:siti-brand                 # tutte le marche
 *   npm run import:siti-brand -- --brand anua # una sola marca (slug)
 *   opzioni: --dry (conta senza scrivere)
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
];

const UA = "SoSBeautySkin/0.1 (import catalogo)";
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function* fetchProducts(dominio: string): AsyncGenerator<ShopifyProduct> {
  const seenHandles = new Set<string>();
  for (let page = 1; page <= 20; page++) {
    const url = `https://${dominio}/products.json?limit=250&page=${page}`;
    let res: Response | null = null;
    for (let attempt = 0; attempt < 4; attempt++) {
      res = await fetch(url, { headers: { "user-agent": UA, accept: "application/json" } });
      if (res.status !== 429) break;
      await sleep(5000 * 2 ** attempt); // limite di richieste: aspetta sempre di più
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
    if (data.products.length < 250) return;
    await sleep(2000);
  }
}

async function upsert(m: MappedSiteProduct, brandId: string) {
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
  };
  await prisma.product.upsert({
    where: { slug: m.slug },
    update: data,
    create: { ...data, slug: m.slug, fonte: "sito_brand", stato: "approvata" },
  });
}

async function main() {
  const args = process.argv.slice(2);
  const only = args.includes("--brand") ? args[args.indexOf("--brand") + 1] : undefined;
  const dry = args.includes("--dry");
  let totale = 0;
  for (const site of BRAND_SITES) {
    if (only && slugify(site.nome) !== only) continue;
    const seen = new Map<string, MappedSiteProduct>();
    let letti = 0;
    for await (const p of fetchProducts(site.dominio)) {
      letti++;
      const m = mapShopifyProduct(p, site);
      // Lo stesso prodotto compare più volte (versioni EU/UK, promo): tieni il primo
      if (m && !seen.has(m.slug)) seen.set(m.slug, m);
    }
    console.log(`${site.nome}: ${seen.size} prodotti su ${letti} letti`);
    if (!dry && seen.size) {
      const slug = slugify(site.nome);
      const brand = await prisma.brand.upsert({
        where: { slug },
        update: { paese: site.paese, sitoUfficiale: `https://${site.dominio}` },
        create: {
          nome: site.nome,
          slug,
          paese: site.paese,
          sitoUfficiale: `https://${site.dominio}`,
        },
      });
      for (const m of seen.values()) await upsert(m, brand.id);
    }
    totale += seen.size;
    await sleep(2000);
  }
  console.log(`Fatto: ${totale} prodotti ${dry ? "da importare" : "importati"}.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
