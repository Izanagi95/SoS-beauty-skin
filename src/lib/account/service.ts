import "server-only";
import { prisma } from "@/lib/db/prisma";
import { features } from "@/lib/env";
import { supabaseAdmin } from "@/lib/auth/supabase";
import { deleteFile } from "@/lib/storage";
import { regenerateSummary } from "@/lib/reviews/service";

/** Tutti i dati personali di un utente (diritto di accesso, art. 15 GDPR). */
export async function exportUserData(userId: string) {
  const profile = await prisma.profile.findUnique({
    where: { userId },
    include: {
      preferiti: { include: { product: { select: { nome: true, slug: true } } } },
      reviews: {
        include: {
          product: { select: { nome: true, slug: true } },
          receipt: { select: { esito: true, note: true } },
        },
      },
    },
  });
  if (!profile) return null;
  const products = await prisma.product.findMany({
    where: { creatoDa: userId },
    select: { nome: true, ean: true, stato: true, creatoIl: true },
  });
  return {
    esportatoIl: new Date().toISOString(),
    profilo: {
      id: profile.userId,
      email: profile.email,
      nome: profile.nome,
      punti: profile.punti,
      badge: profile.badge,
      tipoPelle: profile.tipoPelle,
    },
    preferiti: profile.preferiti.map((f) => ({
      prodotto: f.product.nome,
      link: `/prodotto/${f.product.slug}`,
      salvatoIl: f.creatoIl,
    })),
    recensioni: profile.reviews.map((r) => ({
      prodotto: r.product.nome,
      link: `/prodotto/${r.product.slug}`,
      voto: r.voto,
      testo: r.testo,
      pro: r.pro,
      contro: r.contro,
      mesiUtilizzo: r.mesiUtilizzo,
      stato: r.stato,
      acquistoVerificato: r.verificata,
      scontrino: r.receipt ? { esito: r.receipt.esito, note: r.receipt.note } : null,
      creataIl: r.creatoIl.toISOString(),
    })),
    prodottiAggiunti: products,
  };
}

/**
 * Elimina definitivamente l'account (diritto alla cancellazione, art. 17 GDPR):
 * file degli scontrini, recensioni, profilo e utente di Supabase Auth.
 * I prodotti aggiunti restano nel catalogo (dati pubblici sul prodotto), senza legame con l'utente.
 */
export async function deleteAccount(userId: string): Promise<{ productSlugs: string[] }> {
  const reviews = await prisma.review.findMany({
    where: { userId },
    select: { productId: true, product: { select: { slug: true } }, receipt: { select: { filePath: true } } },
  });

  for (const r of reviews) {
    if (r.receipt?.filePath) await deleteFile("scontrini", r.receipt.filePath);
  }

  await prisma.$transaction([
    prisma.review.deleteMany({ where: { userId } }), // gli scontrini seguono in cascata
    prisma.product.updateMany({ where: { creatoDa: userId }, data: { creatoDa: null } }),
    prisma.profile.deleteMany({ where: { userId } }),
  ]);

  if (features.supabase) {
    const { error } = await supabaseAdmin().auth.admin.deleteUser(userId);
    if (error && !/not found/i.test(error.message)) throw new Error(`Utente Supabase non eliminato: ${error.message}`);
  }

  // Riassunti e voti dei prodotti toccati vanno ricalcolati senza queste recensioni
  const productIds = [...new Set(reviews.map((r) => r.productId))];
  for (const id of productIds) await regenerateSummary(id).catch(() => undefined);

  return { productSlugs: [...new Set(reviews.map((r) => r.product.slug))] };
}
