"use server";

import { revalidateLocalized } from "@/lib/i18n/revalidate";
import { getCurrentUser, requireUser } from "@/lib/auth/session";
import { SKIN_TYPES } from "@/lib/catalog/attributes";
import { prisma } from "@/lib/db/prisma";

/** Salva o toglie un prodotto dai preferiti. Restituisce il nuovo stato (null se non c'è un utente). */
export async function toggleFavorite(productId: string): Promise<boolean | null> {
  const user = await getCurrentUser();
  if (!user || !/^[0-9a-f-]{36}$/i.test(productId)) return null;
  const key = { userId_productId: { userId: user.id, productId } };
  const existing = await prisma.favorite.findUnique({ where: key });
  if (existing) {
    await prisma.favorite.delete({ where: key });
  } else {
    const product = await prisma.product.findFirst({ where: { id: productId, stato: "approvata" }, select: { id: true } });
    if (!product) return false;
    await prisma.favorite.create({ data: { userId: user.id, productId } });
  }
  revalidateLocalized("/profilo");
  return !existing;
}

/** Tipo di pelle del profilo: vuoto per toglierlo. */
export async function setSkinType(form: FormData): Promise<void> {
  const user = await requireUser("/profilo");
  const raw = String(form.get("tipoPelle") ?? "");
  const tipoPelle = raw in SKIN_TYPES ? raw : null;
  await prisma.profile.update({ where: { userId: user.id }, data: { tipoPelle } });
  revalidateLocalized("/profilo");
}
