/**
 * Link al prodotto esatto nei rivenditori: per ogni nostra marca legge la sua pagina nel negozio
 * e salva un'offerta solo per i prodotti che ci sono davvero; toglie quelle dei prodotti spariti.
 *
 *   npx tsx scripts/link-negozi.ts [--negozio cultbeauty] [--brand cosrx] [--dry]
 *
 * Tipi di negozio:
 *  - thg: Lookfantastic, Cult Beauty — /c/brands/<marca>/?pageNumber=N, con prezzo
 *  - shopify: negozi di cosmetica coreana — /collections/vendors?q=<marca>&page=N (pagina normale del
 *    negozio; il prezzo non si abbina in modo sicuro, quindi il pulsante dice "Vedi prezzo")
 */
import "dotenv/config";
import { prisma } from "../src/lib/db/prisma";
import { parseLfList } from "../src/lib/catalog/lookfantastic";
import { matchProduct, type ShopItem } from "../src/lib/catalog/product-match";
import { slugify } from "../src/lib/catalog/slug";

interface Negozio {
  id: string;
  nome: string;
  tipo: "thg" | "shopify";
  origin: string;
}

export const NEGOZI: Negozio[] = [
  { id: "lookfantastic", nome: "Lookfantastic", tipo: "thg", origin: "https://www.lookfantastic.it" },
  { id: "cultbeauty", nome: "Cult Beauty", tipo: "thg", origin: "https://www.cultbeauty.com" },
  { id: "koreanskincare", nome: "Korean Skincare", tipo: "shopify", origin: "https://koreanskincare.it" },
  { id: "skinorea", nome: "Skinorea", tipo: "shopify", origin: "https://skinorea.com" },
  { id: "kbeautystore", nome: "K Beauty Store", tipo: "shopify", origin: "https://kbeautystore.com" },
  { id: "kbeautyworld", nome: "K Beauty World", tipo: "shopify", origin: "https://kbeautyworld.com" },
  { id: "miraiskin", nome: "Mirai Skin", tipo: "shopify", origin: "https://www.mirai-skin.com/it" },
];

const UA = "Mozilla/5.0 (compatible; SoSBeautySkin/0.1; link prodotti)";
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Una pagina; con un 429 aspetta un'ora e riprova (fino a 6 volte). */
async function get(url: string): Promise<string | null> {
  for (let attesa = 0; attesa < 6; attesa++) {
    const res = await fetch(url, {
      headers: { "user-agent": UA, accept: "text/html" },
      signal: AbortSignal.timeout(60_000),
    }).catch(() => null);
    if (res?.status === 429) {
      console.warn(`  troppe richieste (429), aspetto un'ora (${attesa + 1}/6) ${new Date().toLocaleTimeString("it-IT")}`);
      await sleep(60 * 60_000);
      continue;
    }
    return res?.ok ? res.text().catch(() => null) : null;
  }
  return null;
}

/** Prodotti di una pagina "vendor" Shopify: link /products/<handle>, titolo dalle parole dell'handle. */
export function parseShopifyVendorPage(html: string, origin: string): ShopItem[] {
  const out = new Map<string, ShopItem>();
  for (const m of html.matchAll(/href="[^"]*\/products\/([a-z0-9][a-z0-9-]*)/g)) {
    const handle = m[1];
    if (out.has(handle) || /gift-card|advent|calendar/.test(handle)) continue;
    out.set(handle, { url: `${origin}/products/${handle}`, titolo: handle.replace(/-/g, " "), prezzo: null, slug: handle });
  }
  return [...out.values()];
}

async function brandItems(n: Negozio, brand: string): Promise<ShopItem[]> {
  const all = new Map<string, ShopItem>();
  for (let page = 1; page <= 15; page++) {
    const url =
      n.tipo === "thg"
        ? `${n.origin}/c/brands/${slugify(brand)}/?pageNumber=${page}`
        : `${n.origin}/collections/vendors?q=${encodeURIComponent(brand)}&page=${page}`;
    const html = await get(url);
    const items = !html ? [] : n.tipo === "thg" ? parseLfList(html, n.origin) : parseShopifyVendorPage(html, n.origin);
    const fresh = items.filter((i) => !all.has(i.url));
    for (const i of fresh) all.set(i.url, i);
    await sleep(6000);
    if (!fresh.length) break;
  }
  return [...all.values()];
}

async function main() {
  const args = process.argv.slice(2);
  const arg = (k: string) => (args.includes(k) ? args[args.indexOf(k) + 1] : undefined);
  const dry = args.includes("--dry");
  const brands = await prisma.brand.findMany({
    where: { ...(arg("--brand") ? { slug: arg("--brand") } : {}), products: { some: { stato: "approvata" } } },
    select: { id: true, nome: true },
    orderBy: { nome: "asc" },
  });
  for (const n of NEGOZI.filter((x) => !arg("--negozio") || x.id === arg("--negozio"))) {
    let totale = 0;
    for (const b of brands) {
      const items = await brandItems(n, b.nome);
      if (!items.length) continue; // marca non venduta (o pagina non letta): non tocchiamo i link
      const products = await prisma.product.findMany({
        where: { brandId: b.id, stato: "approvata" },
        select: { id: true, nome: true, offers: { where: { negozio: n.nome }, select: { id: true } } },
      });
      let trovati = 0;
      for (const p of products) {
        const m = matchProduct(b.nome, p.nome, items, { brandInSlug: n.tipo === "thg" });
        if (m) trovati++;
        if (dry) {
          if (m) console.log(`  ${p.nome}  →  ${m.titolo} (${m.prezzo ?? "?"} €)`);
        } else if (m) {
          const data = { url: m.url, prezzo: m.prezzo, aggiornatoIl: new Date() };
          if (p.offers[0]) await prisma.offer.update({ where: { id: p.offers[0].id }, data });
          else await prisma.offer.create({ data: { ...data, productId: p.id, negozio: n.nome } });
        } else if (p.offers.length) {
          await prisma.offer.deleteMany({ where: { productId: p.id, negozio: n.nome } });
        }
      }
      console.log(`${n.nome} · ${b.nome}: ${items.length} nel negozio, ${trovati} abbinati su ${products.length}`);
      totale += trovati;
    }
    console.log(`=== ${n.nome}: ${totale} prodotti con link${dry ? " (prova, niente salvato)" : ""}`);
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
