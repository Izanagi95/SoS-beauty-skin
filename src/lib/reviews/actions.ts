"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth/session";
import { prisma } from "@/lib/db/prisma";
import { Prisma } from "@/generated/prisma/client";
import { scoreSpam } from "@/lib/spam/score";
import { rateLimit } from "@/lib/security";
import { deleteFile, saveFile, UploadError } from "@/lib/storage";
import { getActionI18n } from "@/lib/i18n/server";
import type { T } from "@/lib/i18n/locales";

export interface ReviewFormState {
  error?: string;
  fieldErrors?: Partial<
    Record<"voto" | "testo" | "mesiUtilizzo" | "pro" | "contro" | "scontrino", string>
  >;
}

// Lo schema è costruito nella lingua della richiesta (messaggi di errore tradotti)
const reviewSchema = (t: T) =>
  z.object({
    productId: z.string().uuid(),
    voto: z.coerce.number().int().min(1, t("Scegli un voto", "Choose a rating")).max(5),
    // Facoltativo: bastano le stelle. Se c'è, almeno una frase
    testo: z
      .string()
      .trim()
      .max(3000, t("Massimo 3000 caratteri", "3000 characters max"))
      .refine(
        (t) => t.length === 0 || t.length >= 15,
        t(
          "Scrivi almeno una frase (15 caratteri) o lascia vuoto",
          "Write at least one sentence (15 characters) or leave it empty",
        ),
      )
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
  const { t, p } = await getActionI18n();
  const user = await getCurrentUser();
  if (!user)
    return {
      error: t("Devi accedere per scrivere una recensione.", "Please sign in to write a review."),
    };

  if (!rateLimit(`review:${user.id}`, 10, 60 * 60_000)) {
    return {
      error: t(
        "Hai inviato troppe recensioni in poco tempo. Riprova più tardi.",
        "You’ve sent lots of reviews in a short time. Please try again later.",
      ),
    };
  }

  const parsed = reviewSchema(t).safeParse(Object.fromEntries(form));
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
  if (!product || product.stato !== "approvata")
    return { error: t("Prodotto non trovato.", "Product not found.") };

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
  const spam = scoreSpam({
    testo: d.testo,
    altriTesti: altri.map((a) => a.testo),
    recensioniUltime24h: recenti,
  });

  // Il file dello scontrino viene validato prima di toccare il database
  const scontrino = form.get("scontrino");
  const newReceipt = scontrino instanceof File && scontrino.size > 0 ? scontrino : null;
  let filePath: string | null = null;
  if (newReceipt) {
    try {
      filePath = await saveFile("scontrini", newReceipt, user.id, true);
    } catch (e) {
      if (e instanceof UploadError) return { fieldErrors: { scontrino: t(e.message, e.en) } };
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
    // Testo cambiato: le traduzioni vecchie non valgono più (rifatte alla nuova approvazione)
    lingua: null,
    traduzioni: Prisma.DbNull,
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

  redirect(p("/profilo?inviata=1"));
}
