import type { NextRequest } from "next/server";
import { affiliateUrl, getStore, STORES, storeSearchUrl } from "@/lib/affiliate/stores";
import { prisma } from "@/lib/db/prisma";
import { env } from "@/lib/env";
import { clientIp, rateLimit } from "@/lib/security";

/**
 * Uscita verso un negozio: registra il clic e reindirizza.
 * L'URL di destinazione è sempre costruito lato server (nessun open redirect).
 */
export async function GET(req: NextRequest, ctx: RouteContext<"/vai/[productId]">) {
  const { productId } = await ctx.params;
  const offerId = req.nextUrl.searchParams.get("offerta");
  const storeId = req.nextUrl.searchParams.get("negozio");

  const product = await prisma.product
    .findUnique({ where: { id: productId }, include: { brand: true } })
    .catch(() => null);
  if (!product) return new Response("Prodotto non trovato", { status: 404 });

  let target: string | null = null;
  let negozio = "";

  if (offerId) {
    const offer = await prisma.offer.findFirst({ where: { id: offerId, productId } }).catch(() => null);
    if (offer) {
      negozio = offer.negozio;
      target = affiliateUrl(offer.url, getStore(offer.negozio.toLowerCase()), env.awinPublisherId);
    }
  } else if (req.nextUrl.searchParams.get("fonte") && product.fonteUrl?.startsWith("https://")) {
    // Pagina esatta del prodotto sul sito da cui è importato (letta dal DB, non dalla richiesta)
    const host = new URL(product.fonteUrl).hostname.replace(/^www\./, "");
    negozio = host;
    target = affiliateUrl(product.fonteUrl, STORES.find((s) => s.searchUrl.includes(host)), env.awinPublisherId);
  } else if (storeId) {
    const store = getStore(storeId);
    if (store) {
      negozio = store.id;
      const query = [product.brand?.nome, product.nome].filter(Boolean).join(" ");
      target = affiliateUrl(storeSearchUrl(store, query), store, env.awinPublisherId);
    }
  }

  if (!target) return new Response("Negozio non valido", { status: 400 });

  // Il redirect funziona sempre; i clic si contano entro un limite per IP (niente statistiche gonfiate)
  if (rateLimit(`click:${clientIp(req.headers)}`, 30, 60_000)) {
    await prisma.click.create({ data: { productId, negozio } }).catch(() => undefined);
  }
  return new Response(null, {
    status: 302,
    headers: { location: target, "cache-control": "no-store", "x-robots-tag": "noindex" },
  });
}
