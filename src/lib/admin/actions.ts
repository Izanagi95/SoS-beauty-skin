"use server";

import { revalidateLocalized } from "@/lib/i18n/revalidate";
import { after } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth/session";
import { prisma } from "@/lib/db/prisma";
import { buildSearchText, detectSkinTypes } from "@/lib/catalog/attributes";
import { slugify } from "@/lib/catalog/slug";
import { recomputeUserStats, regenerateSummary } from "@/lib/reviews/service";
import { translateReview } from "@/lib/reviews/translate";
import { deleteFile } from "@/lib/storage";

const id = z.string().uuid();
const note = (f: FormData) => {
  const v = f.get("note");
  return typeof v === "string" && v.trim() ? v.trim().slice(0, 500) : null;
};

/** Dopo ogni moderazione: punti/badge, riassunto IA in background, pagina prodotto aggiornata. */
async function afterReviewChange(reviewId: string) {
  const r = await prisma.review.findUniqueOrThrow({
    where: { id: reviewId },
    include: { product: { select: { slug: true, brand: { select: { slug: true } } } } },
  });
  await recomputeUserStats(r.userId);
  revalidateLocalized(`/prodotto/${r.product.slug}`);
  if (r.product.brand) revalidateLocalized(`/brand/${r.product.brand.slug}`);
  revalidateLocalized("/admin");
  after(async () => {
    // Traduzione nell'altra lingua del sito, una volta sola per ogni versione approvata
    if (r.stato === "approvata" && r.traduzioni == null) {
      try {
        await translateReview(r.id);
      } catch (e) {
        console.error("Recensione non tradotta", r.id, e);
      }
    }
    try {
      await regenerateSummary(r.productId);
      revalidateLocalized(`/prodotto/${r.product.slug}`);
    } catch (e) {
      console.error("Riassunto non generato", r.productId, e);
    }
  });
}

export async function moderateReview(form: FormData) {
  await requireAdmin();
  const reviewId = id.parse(form.get("reviewId"));
  const decision = z.enum(["approvata", "rifiutata"]).parse(form.get("decision"));
  await prisma.review.update({ where: { id: reviewId }, data: { stato: decision } });
  await afterReviewChange(reviewId);
}

export async function moderateReceipt(form: FormData) {
  await requireAdmin();
  const receiptId = id.parse(form.get("receiptId"));
  const decision = z.enum(["approvata", "rifiutata"]).parse(form.get("decision"));
  const before = await prisma.receipt.findUniqueOrThrow({ where: { id: receiptId } });
  // Minimizzazione dei dati: dopo la decisione il file non serve più, resta solo l'esito
  if (before.filePath) await deleteFile("scontrini", before.filePath);
  const receipt = await prisma.receipt.update({
    where: { id: receiptId },
    data: { esito: decision, note: note(form), filePath: null },
  });
  await prisma.review.update({
    where: { id: receipt.reviewId },
    data: { verificata: decision === "approvata" },
  });
  await afterReviewChange(receipt.reviewId);
}

const productEdit = z.object({
  productId: id,
  decision: z.enum(["approvata", "rifiutata"]),
  nome: z.string().trim().min(3).max(150),
  brand: z.string().trim().min(2).max(80),
});

export async function moderateProduct(form: FormData) {
  await requireAdmin();
  const d = productEdit.parse(Object.fromEntries(form));
  const brandSlug = slugify(d.brand);
  const brand = await prisma.brand.upsert({
    where: { slug: brandSlug },
    update: {},
    create: { nome: d.brand, slug: brandSlug },
  });
  const p = await prisma.product.update({
    where: { id: d.productId },
    data: {
      stato: d.decision,
      nome: d.nome,
      brandId: brand.id,
      searchText: buildSearchText(d.brand, d.nome),
      tags: detectSkinTypes(d.nome),
    },
  });
  if (p.creatoDa) await recomputeUserStats(p.creatoDa).catch(() => undefined);
  revalidateLocalized("/admin");
  revalidateLocalized(`/prodotto/${p.slug}`);
}

export async function regenerateSummaryAction(form: FormData) {
  await requireAdmin();
  const productId = id.parse(form.get("productId"));
  await regenerateSummary(productId);
  const p = await prisma.product.findUniqueOrThrow({ where: { id: productId } });
  revalidateLocalized(`/prodotto/${p.slug}`);
  revalidateLocalized("/admin");
}
