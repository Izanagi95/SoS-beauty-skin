import "server-only";
import { cache } from "react";
import { prisma } from "@/lib/db/prisma";
import { shouldWarnCounterfeit } from "@/lib/reviews/counterfeit";
import type { SummaryPoint } from "@/lib/ai/summary";
import { CONCERNS, matchesConcern, type Concern } from "./concerns";
import { productTypePg } from "./product-type";
import { searchProducts } from "@/lib/search/search";

export const getProductBySlug = cache(async (slug: string) => {
  const product = await prisma.product.findUnique({
    where: { slug },
    include: {
      brand: true,
      offers: { orderBy: { prezzo: "asc" } },
      summary: true,
    },
  });
  if (!product || product.stato !== "approvata") return null;

  const [reviews, stats, ricompra] = await Promise.all([
    prisma.review.findMany({
      where: { productId: product.id, stato: "approvata" },
      orderBy: [{ verificata: "desc" }, { creatoIl: "desc" }],
      take: 50,
      include: { user: { select: { nome: true, badge: true } } },
    }),
    prisma.review.groupBy({
      by: ["verificata"],
      where: { productId: product.id, stato: "approvata" },
      _avg: { voto: true },
      _count: { _all: true },
    }),
    prisma.review.groupBy({
      by: ["ricomprerei"],
      where: { productId: product.id, stato: "approvata", ricomprerei: { not: null } },
      _count: { _all: true },
    }),
  ]);
  const risposte = ricompra.reduce((s, g) => s + g._count._all, 0);
  const si = ricompra.find((g) => g.ricomprerei)?._count._all ?? 0;

  const total = stats.reduce((s, g) => s + g._count._all, 0);
  const verified = stats.find((g) => g.verificata);
  const avgAll = total
    ? stats.reduce((s, g) => s + (g._avg.voto ?? 0) * g._count._all, 0) / total
    : null;

  const recentTexts = [...reviews]
    .sort((a, b) => b.creatoIl.getTime() - a.creatoIl.getTime())
    .map((r) => r.testo);

  return {
    product,
    reviews,
    stats: {
      total,
      verified: verified?._count._all ?? 0,
      /** Il voto "reale" usa solo le recensioni con scontrino verificato, se ce ne sono almeno 3. */
      votoReale:
        verified && verified._count._all >= 3 ? verified._avg.voto : null,
      votoMedio: avgAll,
      /** Percentuale che lo ricomprerebbe, se hanno risposto almeno in 3 */
      ricompra: risposte >= 3 ? Math.round((si / risposte) * 100) : null,
    },
    summary: product.summary
      ? {
          pro: product.summary.pro as unknown as SummaryPoint[],
          contro: product.summary.contro as unknown as SummaryPoint[],
          difetti: product.summary.difetti as unknown as SummaryPoint[],
          nRecensioni: product.summary.nRecensioni,
          generatoIl: product.summary.generatoIl,
        }
      : null,
    counterfeitWarning: shouldWarnCounterfeit(recentTexts),
  };
});

export type ProductPageData = NonNullable<Awaited<ReturnType<typeof getProductBySlug>>>;

export const getBrandBySlug = cache(async (slug: string) => {
  return prisma.brand.findUnique({ where: { slug } });
});

/**
 * Prodotti simili: stesso tipo (siero, crema…) e almeno uno degli stessi problemi della pelle.
 * Prima i prodotti con voto e le schede complete (ordinamento "voto" della ricerca).
 */
export const getSimilarProducts = cache(
  async (p: { id: string; nome: string; ingredienti: string | null; descrizione: string | null }) => {
    const testo = [p.nome, p.ingredienti, p.descrizione].filter(Boolean).join(" ");
    const problemi = (Object.keys(CONCERNS) as Concern[]).filter((c) => matchesConcern(c, testo));
    const tipo = productTypePg(p.nome) ?? undefined;
    if (!tipo && !problemi.length) return [];
    return searchProducts({ tipo, problemi, escludiId: p.id, sort: "voto", limit: 6 });
  },
);
