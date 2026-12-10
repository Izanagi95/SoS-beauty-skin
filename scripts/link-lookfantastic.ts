/**
 * Link diretti e prezzi da Lookfantastic: per ogni nostra marca legge la sua pagina sul negozio
 * e salva un'offerta solo per i prodotti che ci sono davvero (pagina del prodotto esatto).
 *
 *   npx tsx scripts/link-lookfantastic.ts [--brand cosrx] [--dry]
 */
import "dotenv/config";
import { prisma } from "../src/lib/db/prisma";
import { LF_ORIGIN, matchLf, parseLfList, type LfItem } from "../src/lib/catalog/lookfantastic";
import { slugify } from "../src/lib/catalog/slug";

const NEGOZIO = "Lookfantastic";
const UA = "Mozilla/5.0 (compatible; SoSBeautySkin/0.1; link prodotti)";
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Una pagina; con un 429 aspetta un'ora e riprova (fino a 6 volte). */
async function get(url: string): Promise<string | null> {
  for (let attesa = 0; attesa < 6; attesa++) {
    const res = await fetch(url, { headers: { "user-agent": UA, accept: "text/html" }, signal: AbortSignal.timeout(60_000) }).catch(
      () => null,
    );
    if (res?.status === 429) {
      console.warn(`  troppe richieste (429), aspetto un'ora (${attesa + 1}/6) ${new Date().toLocaleTimeString("it-IT")}`);
      await sleep(60 * 60_000);
      continue;
    }
    return res?.ok ? res.text() : null;
  }
  return null;
}

async function brandItems(slug: string): Promise<LfItem[]> {
  const all = new Map<string, LfItem>();
  for (let page = 1; page <= 15; page++) {
    const html = await get(`${LF_ORIGIN}/c/brands/${slug}/?pageNumber=${page}`);
    const items = html ? parseLfList(html) : [];
    const fresh = items.filter((i) => !all.has(i.url));
    for (const i of fresh) all.set(i.url, i);
    await sleep(6000);
    if (!fresh.length) break;
  }
  return [...all.values()];
}

async function main() {
  const args = process.argv.slice(2);
  const only = args.includes("--brand") ? args[args.indexOf("--brand") + 1] : undefined;
  const dry = args.includes("--dry");
  const brands = await prisma.brand.findMany({
    where: { ...(only ? { slug: only } : {}), products: { some: { stato: "approvata" } } },
    select: { id: true, nome: true, slug: true },
    orderBy: { nome: "asc" },
  });
  let totale = 0;
  for (const b of brands) {
    const items = await brandItems(slugify(b.nome));
    if (!items.length) continue;
    const products = await prisma.product.findMany({
      where: { brandId: b.id, stato: "approvata" },
      select: { id: true, nome: true, offers: { where: { negozio: NEGOZIO }, select: { id: true } } },
    });
    let trovati = 0;
    for (const p of products) {
      const m = matchLf(b.nome, p.nome, items);
      if (dry) {
        if (m) console.log(`  ${p.nome}  →  ${m.titolo} (${m.prezzo ?? "?"} €)`);
      } else if (m) {
        const data = { url: m.url, prezzo: m.prezzo, aggiornatoIl: new Date() };
        if (p.offers[0]) await prisma.offer.update({ where: { id: p.offers[0].id }, data });
        else await prisma.offer.create({ data: { ...data, productId: p.id, negozio: NEGOZIO } });
      } else if (p.offers.length) {
        // Non più in vendita lì: niente link che porta a una pagina vuota
        await prisma.offer.deleteMany({ where: { productId: p.id, negozio: NEGOZIO } });
      }
      if (m) trovati++;
    }
    console.log(`${b.nome}: ${items.length} su Lookfantastic, ${trovati} abbinati su ${products.length} nostri`);
    totale += trovati;
  }
  console.log(`Fatto: ${totale} prodotti con link a Lookfantastic${dry ? " (prova, niente salvato)" : ""}.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
