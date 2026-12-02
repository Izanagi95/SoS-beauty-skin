import "server-only";
import { prisma } from "@/lib/db/prisma";
import { mapObfProduct, OBF_FIELDS, type ObfProduct } from "./obf";

export type EanLookup =
  | { status: "trovato"; slug: string }
  | { status: "in_attesa" }
  | { status: "non_trovato" };

/**
 * Cerca un EAN nel catalogo; se manca, prova Open Beauty Facts e lo importa al volo.
 */
export async function lookupEan(ean: string): Promise<EanLookup> {
  const existing = await prisma.product.findUnique({ where: { ean } });
  if (existing) return existing.stato === "approvata" ? { status: "trovato", slug: existing.slug } : { status: "in_attesa" };

  try {
    const url = `https://world.openbeautyfacts.org/api/v2/product/${ean}?fields=${OBF_FIELDS.join(",")}`;
    const res = await fetch(url, {
      headers: { "user-agent": "RecensioniReali/0.1" },
      signal: AbortSignal.timeout(4000),
    });
    if (!res.ok) return { status: "non_trovato" };
    const data = (await res.json()) as { status?: number; product?: ObfProduct };
    if (data.status !== 1 || !data.product) return { status: "non_trovato" };
    const m = mapObfProduct({ ...data.product, code: ean });
    if (!m) return { status: "non_trovato" };

    const brand = m.brand
      ? await prisma.brand.upsert({ where: { slug: m.brand.slug }, update: {}, create: m.brand })
      : null;
    const created = await prisma.product.create({
      data: {
        ean: m.ean,
        slug: m.slug,
        nome: m.nome,
        brandId: brand?.id,
        categoria: m.categoria,
        ingredienti: m.ingredienti,
        immagineUrl: m.immagineUrl,
        tags: m.tags,
        senzaProfumo: m.senzaProfumo,
        searchText: m.searchText,
        fonte: "obf",
        stato: "approvata",
      },
    });
    return { status: "trovato", slug: created.slug };
  } catch {
    return { status: "non_trovato" };
  }
}
