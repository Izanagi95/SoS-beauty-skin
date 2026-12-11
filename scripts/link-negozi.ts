/**
 * Link diretti e prezzi dai rivenditori europei di cosmetica coreana su Shopify (catalogo pubblico
 * /products.json, prezzi in euro). Salva un'offerta solo per i prodotti che il negozio vende davvero
 * ed è disponibile; toglie quelle dei prodotti che non ha più.
 *
 *   npx tsx scripts/link-negozi.ts [--negozio skinorea] [--brand cosrx] [--dry]
 */
import "dotenv/config";
import { prisma } from "../src/lib/db/prisma";
import { compactName, matchProduct, type ShopItem } from "../src/lib/catalog/product-match";
import { stripHtml } from "../src/lib/catalog/shopify";

/** Negozi con catalogo Shopify pubblico e prezzi in euro, che spediscono in Italia. */
export const SHOPIFY_STORES = [
  { id: "koreanskincare", nome: "Korean Skincare", dominio: "koreanskincare.it" },
  { id: "skinorea", nome: "Skinorea", dominio: "skinorea.com" },
  { id: "kbeautystore", nome: "K Beauty Store", dominio: "kbeautystore.com" },
  { id: "kbeautyworld", nome: "K Beauty World", dominio: "kbeautyworld.com" },
];

interface ShopifyItem {
  title: string;
  handle: string;
  vendor?: string;
  product_type?: string;
  variants?: { price?: string; available?: boolean }[];
}

const UA = "Mozilla/5.0 (compatible; SoSBeautySkin/0.1; link prodotti)";
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function getJson(url: string): Promise<{ products?: ShopifyItem[] } | null> {
  for (let attesa = 0; attesa < 6; attesa++) {
    const res = await fetch(url, {
      headers: { "user-agent": UA, accept: "application/json" },
      signal: AbortSignal.timeout(60_000),
    }).catch(() => null);
    if (res?.status === 429) {
      console.warn(`  troppe richieste (429), aspetto un'ora (${attesa + 1}/6) ${new Date().toLocaleTimeString("it-IT")}`);
      await sleep(60 * 60_000);
      continue;
    }
    return res?.ok ? ((await res.json().catch(() => null)) as { products?: ShopifyItem[] } | null) : null;
  }
  return null;
}

/** Tutto il catalogo disponibile del negozio, diviso per marca (vendor compattato). */
async function catalog(dominio: string): Promise<Map<string, ShopItem[]>> {
  const byVendor = new Map<string, ShopItem[]>();
  const seen = new Set<string>();
  for (let page = 1; page <= 60; page++) {
    const data = await getJson(`https://${dominio}/products.json?limit=250&page=${page}`);
    const fresh = (data?.products ?? []).filter((p) => p.handle && !seen.has(p.handle));
    if (!fresh.length) break;
    for (const p of fresh) {
      seen.add(p.handle);
      const v = p.variants?.find((x) => x.available) ?? null;
      if (!v || !p.vendor) continue; // esaurito: niente link
      const prezzo = Number(v.price);
      const key = compactName(p.vendor);
      const list = byVendor.get(key) ?? [];
      list.push({
        url: `https://${dominio}/products/${p.handle}`,
        titolo: stripHtml(p.title),
        prezzo: prezzo > 0 ? prezzo : null,
        slug: p.handle,
      });
      byVendor.set(key, list);
    }
    if (page % 5 === 0) console.log(`  ${dominio}: ${seen.size} prodotti letti`);
    await sleep(15_000);
  }
  return byVendor;
}

/** Le schede della nostra marca: vendor uguale, o uno contiene l'altro ("Dear Klairs" e "Klairs"). */
function itemsOfBrand(byVendor: Map<string, ShopItem[]>, brand: string): ShopItem[] | null {
  const b = compactName(brand);
  if (b.length < 3) return null;
  const exact = byVendor.get(b);
  if (exact) return exact;
  for (const [v, items] of byVendor) if (v.length >= 4 && b.length >= 4 && (v.includes(b) || b.includes(v))) return items;
  return null;
}

async function main() {
  const args = process.argv.slice(2);
  const arg = (k: string) => (args.includes(k) ? args[args.indexOf(k) + 1] : undefined);
  const dry = args.includes("--dry");
  const brands = await prisma.brand.findMany({
    where: { ...(arg("--brand") ? { slug: arg("--brand") } : {}), products: { some: { stato: "approvata" } } },
    select: { id: true, nome: true },
  });
  for (const store of SHOPIFY_STORES.filter((s) => !arg("--negozio") || s.id === arg("--negozio"))) {
    const byVendor = await catalog(store.dominio);
    console.log(`${store.nome}: ${[...byVendor.values()].flat().length} prodotti disponibili, ${byVendor.size} marche`);
    if (!byVendor.size) continue; // catalogo non letto: non tocchiamo i link esistenti
    let totale = 0;
    for (const b of brands) {
      const items = itemsOfBrand(byVendor, b.nome) ?? [];
      const products = await prisma.product.findMany({
        where: { brandId: b.id, stato: "approvata" },
        select: { id: true, nome: true, offers: { where: { negozio: store.nome }, select: { id: true } } },
      });
      let trovati = 0;
      for (const p of products) {
        const m = items.length ? matchProduct(b.nome, p.nome, items) : null;
        if (m) trovati++;
        if (dry) {
          if (m) console.log(`  ${b.nome} ${p.nome}  →  ${m.titolo} (${m.prezzo ?? "?"} €)`);
        } else if (m) {
          const data = { url: m.url, prezzo: m.prezzo, aggiornatoIl: new Date() };
          if (p.offers[0]) await prisma.offer.update({ where: { id: p.offers[0].id }, data });
          else await prisma.offer.create({ data: { ...data, productId: p.id, negozio: store.nome } });
        } else if (p.offers.length) {
          await prisma.offer.deleteMany({ where: { productId: p.id, negozio: store.nome } });
        }
      }
      if (trovati) console.log(`  ${b.nome}: ${trovati} su ${products.length}`);
      totale += trovati;
    }
    console.log(`${store.nome}: ${totale} prodotti con link${dry ? " (prova, niente salvato)" : ""}`);
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
