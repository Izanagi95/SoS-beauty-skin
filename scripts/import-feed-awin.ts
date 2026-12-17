/**
 * Import dei cataloghi prodotti Awin: per i nostri prodotti trovati nel feed (per EAN o marca + nome identici)
 * - salva/aggiorna l'offerta del negozio (link alla pagina esatta e prezzo);
 * - completa descrizione e foto se mancano (la traduzione si fa poi a parte).
 * Non crea prodotti nuovi.
 *
 * Serve nel .env: AWIN_FEED_KEY (Toolbox → Create-a-Feed) e AWIN_FEED_IDS (ID dei feed, separati da virgola).
 *
 *   npm run import:awin            # importa
 *   npm run import:awin -- --dry   # mostra soltanto
 * Si può rilanciare quando si vuole (es. una volta alla settimana per i prezzi).
 */
import "dotenv/config";
import { gunzipSync } from "node:zlib";
import { prisma } from "../src/lib/db/prisma";
import { env } from "../src/lib/env";
import { storeFor } from "../src/lib/affiliate/stores";
import { awinFeedUrl, cleanDescription, makeMatcher, parseCsv, toAwinRows } from "../src/lib/catalog/awin-feed";

const DRY = process.argv.includes("--dry");

async function main() {
  const feedIds = (process.env.AWIN_FEED_IDS ?? "").split(",").map((s) => s.trim()).filter(Boolean);
  if (!env.awinFeedKey || !feedIds.length) {
    throw new Error("Servono AWIN_FEED_KEY e AWIN_FEED_IDS nel .env (vedi AFFILIAZIONI.md)");
  }

  const res = await fetch(awinFeedUrl(env.awinFeedKey, feedIds), { signal: AbortSignal.timeout(10 * 60_000) });
  if (!res.ok) throw new Error(`Feed Awin: HTTP ${res.status}`);
  const rows = toAwinRows(parseCsv(gunzipSync(Buffer.from(await res.arrayBuffer())).toString("utf8")));
  console.log(`${rows.length} righe nel feed`);

  const products = await prisma.product.findMany({
    where: { stato: "approvata" },
    select: { id: true, ean: true, nome: true, descrizione: true, immagineUrl: true, brand: { select: { nome: true } } },
  });
  const byId = new Map(products.map((p) => [p.id, p]));
  const match = makeMatcher(products.map((p) => ({ id: p.id, ean: p.ean, nome: p.nome, brand: p.brand?.nome ?? null })));

  let trovati = 0;
  let offerte = 0;
  let descrizioni = 0;
  let foto = 0;
  const saltati = new Map<string, number>();

  for (const r of rows) {
    const productId = match(r);
    if (!productId) continue;
    const url = r.merchant_deep_link;
    // Solo negozi della nostra whitelist e solo link https
    const store = url?.startsWith("https://") ? storeFor(url) : undefined;
    if (!store) {
      saltati.set(r.merchant_name, (saltati.get(r.merchant_name) ?? 0) + 1);
      continue;
    }
    if (r.in_stock === "0") continue;
    trovati++;
    const p = byId.get(productId)!;
    const prezzo = r.currency === "EUR" && Number(r.search_price) > 0 ? Number(r.search_price) : null;

    if (DRY) {
      if (trovati <= 10) console.log(`${p.nome} → ${store.nome} ${prezzo ?? ""} ${url}`);
      continue;
    }

    const esistente = await prisma.offer.findFirst({ where: { productId, negozio: store.nome } });
    if (esistente) await prisma.offer.update({ where: { id: esistente.id }, data: { url, prezzo } });
    else await prisma.offer.create({ data: { productId, negozio: store.nome, url, prezzo } });
    offerte++;

    const data: { descrizione?: string; immagineUrl?: string } = {};
    const descr = !p.descrizione ? cleanDescription(r.description ?? "") : null;
    if (descr) data.descrizione = descr;
    if (!p.immagineUrl && r.merchant_image_url?.startsWith("https://")) data.immagineUrl = r.merchant_image_url;
    if (Object.keys(data).length) {
      await prisma.product.update({ where: { id: productId }, data });
      if (data.descrizione) descrizioni++;
      if (data.immagineUrl) foto++;
      Object.assign(p, data);
    }
  }

  console.log(`Prodotti trovati: ${trovati}; offerte salvate: ${offerte}; descrizioni aggiunte: ${descrizioni}; foto aggiunte: ${foto}`);
  if (saltati.size) {
    console.log("Negozi non nella whitelist (aggiungerli in src/lib/affiliate/stores.ts se vanno mostrati):");
    for (const [n, c] of saltati) console.log(`  ${n}: ${c} prodotti`);
  }
  await prisma.$disconnect();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
