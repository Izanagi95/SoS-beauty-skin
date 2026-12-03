import "server-only";
import { prisma } from "@/lib/db/prisma";
import { CLIP_MODEL_TAG, cosine, fromBytes } from "./clip";

export interface LookMatch {
  slug: string;
  nome: string;
  brand: string | null;
  immagineUrl: string | null;
  score: number;
}

/**
 * Soglie calibrate su 100 foto simulate (ritaglio, rotazione, luce, sfondo, compressione) contro ~500 prodotti.
 * Conta il distacco tra il primo e il secondo: con un distacco di almeno 0,05 il primo era giusto 60 volte su 62.
 * Sotto, il primo era giusto ~3 volte su 4: si propongono i primi 3 come "forse".
 */
export const LOOK_MARGIN = 0.05;
/** Sotto questa similarità la foto non somiglia a nessun prodotto del catalogo. */
export const LOOK_MIN = 0.6;

interface Entry {
  id: string;
  v: Float32Array;
}

let cache: { at: number; entries: Entry[] } | null = null;
const TTL_MS = 10 * 60_000;

/** Tutte le impronte in memoria (10.000 prodotti ≈ 20 MB): il confronto è un semplice ciclo. */
async function entries(): Promise<Entry[]> {
  if (cache && Date.now() - cache.at < TTL_MS) return cache.entries;
  const rows = await prisma.productImageEmbedding.findMany({
    where: { modello: CLIP_MODEL_TAG, product: { stato: "approvata" } },
    select: { productId: true, vettore: true },
  });
  cache = { at: Date.now(), entries: rows.map((r) => ({ id: r.productId, v: fromBytes(r.vettore) })) };
  return cache.entries;
}

/** Prodotti del catalogo la cui foto somiglia di più a quella dell'utente. */
export async function matchLook(
  query: Float32Array,
  limit = 5,
): Promise<{ candidati: LookMatch[]; incerti: boolean }> {
  const ranked = (await entries())
    .map((e) => ({ id: e.id, score: cosine(query, e.v) }))
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);
  // Il distacco si misura sempre sul secondo in classifica, anche se è sotto la soglia minima
  const sicuro = !ranked[1] || ranked[0].score - ranked[1].score >= LOOK_MARGIN;
  const top = ranked.filter((x) => x.score >= LOOK_MIN);
  if (!top.length) return { candidati: [], incerti: false };

  const products = await prisma.product.findMany({
    where: { id: { in: top.map((t) => t.id) } },
    select: { id: true, slug: true, nome: true, immagineUrl: true, brand: { select: { nome: true } } },
  });
  const byId = new Map(products.map((p) => [p.id, p]));
  const all = top.flatMap((t) => {
    const p = byId.get(t.id);
    return p
      ? [{ slug: p.slug, nome: p.nome, brand: p.brand?.nome ?? null, immagineUrl: p.immagineUrl, score: t.score }]
      : [];
  });
  return sicuro ? { candidati: all.slice(0, 1), incerti: false } : { candidati: all.slice(0, 3), incerti: true };
}
