"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth/session";
import { prisma } from "@/lib/db/prisma";
import { scoreSpam } from "@/lib/spam/score";
import { rateLimit } from "@/lib/security";
import { deleteFile, saveFile, UploadError } from "@/lib/storage";

export interface ReviewFormState {
  error?: string;
  fieldErrors?: Partial<Record<"voto" | "testo" | "mesiUtilizzo" | "pro" | "contro" | "scontrino", string>>;
}

const reviewSchema = z.object({
  productId: z.string().uuid(),
  voto: z.coerce.number().int().min(1, "Scegli un voto").max(5),
  // Facoltativo: bastano le stelle. Se c'è, almeno una frase
  testo: z
    .string()
    .trim()
    .max(3000, "Massimo 3000 caratteri")
    .refine((t) => t.length === 0 || t.length >= 15, "Scrivi almeno una frase (15 caratteri) o lascia vuoto")
    .optional()
    .default(""),
  mesiUtilizzo: z.preprocess(
    (v) => (v === "" || v == null ? undefined : v),
    z.coerce.number().int().min(0).max(120).optional(),
  ),
  ricomprerei: z.enum(["si", "no"]).optional(),
  pro: z.string().trim().max(300).optional(),
  contro: z.string().trim().max(300).optional(),
});

export async function submitReview(_: ReviewFormState, form: FormData): Promise<ReviewFormState> {
  const user = await getCurrentUser();
  if (!user) return { error: "Devi accedere per scrivere una recensione." };

  if (!rateLimit(`review:${user.id}`, 10, 60 * 60_000)) {
    return { error: "Hai inviato troppe recensioni in poco tempo. Riprova più tardi." };
  }

  const parsed = reviewSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) {
    const fieldErrors: ReviewFormState["fieldErrors"] = {};
    for (const issue of parsed.error.issues) {
      const k = issue.path[0] as keyof NonNullable<ReviewFormState["fieldErrors"]>;
      fieldErrors[k] ??= issue.message;
    }
    return { fieldErrors };
  }
  const d = parsed.data;

  const product = await prisma.product.findUnique({ where: { id: d.productId } });
  if (!product || product.stato !== "approvata") return { error: "Prodotto non trovato." };

  const [altri, recenti] = await Promise.all([
    prisma.review.findMany({
      where: { productId: d.productId, NOT: { userId: user.id } },
      select: { testo: true },
      orderBy: { creatoIl: "desc" },
      take: 200,
    }),
    prisma.review.count({
      where: { userId: user.id, creatoIl: { gte: new Date(Date.now() - 24 * 3600 * 1000) } },
    }),
  ]);
  const spam = scoreSpam({ testo: d.testo, altriTesti: altri.map((a) => a.testo), recensioniUltime24h: recenti });

  // Il file dello scontrino viene validato prima di toccare il database
  const scontrino = form.get("scontrino");
  const newReceipt = scontrino instanceof File && scontrino.size > 0 ? scontrino : null;
  let filePath: string | null = null;
  if (newReceipt) {
    try {
      filePath = await saveFile("scontrini", newReceipt, user.id, true);
    } catch (e) {
      if (e instanceof UploadError) return { fieldErrors: { scontrino: e.message } };
      throw e;
    }
  }

  const data = {
    voto: d.voto,
    testo: d.testo,
    pro: d.pro || null,
    contro: d.contro || null,
    mesiUtilizzo: d.mesiUtilizzo ?? null,
    ricomprerei: d.ricomprerei ? d.ricomprerei === "si" : null,
    spamScore: spam.score,
    // Ogni modifica del testo torna in moderazione. L'acquisto già verificato resta verificato
    // (lo scontrino viene cancellato dopo la verifica); un nuovo scontrino va riverificato.
    stato: "in_attesa" as const,
    ...(filePath ? { verificata: false } : {}),
  };
  const review = await prisma.review.upsert({
    where: { productId_userId: { productId: d.productId, userId: user.id } },
    update: data,
    create: { ...data, productId: d.productId, userId: user.id },
  });

  if (filePath) {
    const old = await prisma.receipt.findUnique({ where: { reviewId: review.id } });
    await prisma.receipt.upsert({
      where: { reviewId: review.id },
      update: { filePath, esito: "in_attesa", note: null },
      create: { reviewId: review.id, filePath },
    });
    if (old?.filePath) await deleteFile("scontrini", old.filePath);
  }

  redirect(`/profilo?inviata=1`);
}
