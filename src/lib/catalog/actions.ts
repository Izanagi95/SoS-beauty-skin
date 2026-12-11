"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth/session";
import { prisma } from "@/lib/db/prisma";
import { publicUrl, saveFile, UploadError } from "@/lib/storage";
import { getActionI18n } from "@/lib/i18n/server";
import type { T } from "@/lib/i18n/locales";
import { rateLimit } from "@/lib/security";
import { buildSearchText, detectFragranceFree, detectSkinTypes } from "./attributes";
import { cleanEan, isValidEan } from "./ean";
import { detectCategory } from "./obf";
import { productSlug, slugify } from "./slug";

export interface AddProductState {
  error?: string;
  fieldErrors?: Partial<Record<"nome" | "brand" | "ean" | "fronte" | "retro", string>>;
}

const makeSchema = (t: T) =>
  z.object({
    nome: z.string().trim().min(3, t("Nome troppo corto", "Name too short")).max(150),
    brand: z.string().trim().min(2, t("Indica il brand", "Enter the brand")).max(80),
    ean: z
      .string()
      .transform(cleanEan)
      .refine((v) => v === "" || isValidEan(v), t("Codice a barre non valido", "Invalid barcode")),
    ingredienti: z.string().trim().max(5000).optional(),
  });

export async function addProduct(_: AddProductState, form: FormData): Promise<AddProductState> {
  const { t, p } = await getActionI18n();
  const user = await getCurrentUser();
  if (!user) return { error: t("Devi accedere per aggiungere un prodotto.", "You need to sign in to add a product.") };

  if (!rateLimit(`product:${user.id}`, 10, 60 * 60_000)) {
    return {
      error: t(
        "Hai aggiunto troppi prodotti in poco tempo. Riprova più tardi.",
        "You've added too many products in a short time. Try again later.",
      ),
    };
  }

  const parsed = makeSchema(t).safeParse({
    nome: form.get("nome"),
    brand: form.get("brand"),
    ean: form.get("ean") ?? "",
    ingredienti: form.get("ingredienti") ?? undefined,
  });
  if (!parsed.success) {
    const fieldErrors: AddProductState["fieldErrors"] = {};
    for (const i of parsed.error.issues) fieldErrors[i.path[0] as "nome"] ??= i.message;
    return { fieldErrors };
  }
  const d = parsed.data;

  const fronte = form.get("fronte");
  const retro = form.get("retro");
  if (!(fronte instanceof File) || fronte.size === 0)
    return { fieldErrors: { fronte: t("Serve la foto frontale", "We need a photo of the front") } };
  if (!(retro instanceof File) || retro.size === 0)
    return { fieldErrors: { retro: t("Serve la foto del retro", "We need a photo of the back") } };

  if (d.ean) {
    const exists = await prisma.product.findUnique({ where: { ean: d.ean } });
    if (exists) {
      if (exists.stato === "approvata") redirect(p(`/prodotto/${exists.slug}`));
      return {
        error: t(
          "Questo prodotto è già stato segnalato ed è in attesa di verifica.",
          "This product has already been submitted and is waiting to be checked.",
        ),
      };
    }
  }

  let fronteKey: string;
  let retroKey: string;
  try {
    fronteKey = await saveFile("prodotti", fronte, user.id);
    retroKey = await saveFile("prodotti", retro, user.id);
  } catch (e) {
    if (e instanceof UploadError) return { error: t(e.message, e.en) };
    throw e;
  }

  const brandSlug = slugify(d.brand);
  const brand = await prisma.brand.upsert({
    where: { slug: brandSlug },
    update: {},
    create: { nome: d.brand, slug: brandSlug },
  });
  const ingredienti = d.ingredienti || null;

  await prisma.product.create({
    data: {
      ean: d.ean || null,
      nome: d.nome,
      slug: productSlug(d.brand, d.nome, d.ean || null),
      brandId: brand.id,
      categoria: detectCategory(d.nome, []),
      ingredienti,
      immagineUrl: publicUrl("prodotti", fronteKey),
      immagineRetroUrl: publicUrl("prodotti", retroKey),
      tags: detectSkinTypes(d.nome),
      senzaProfumo: detectFragranceFree(ingredienti),
      searchText: buildSearchText(d.brand, d.nome),
      fonte: "utente",
      stato: "in_attesa",
      creatoDa: user.id,
    },
  });

  redirect(p("/profilo?prodotto=1"));
}

export type LinkBarcodeResult =
  { ok: true; slug: string } | { ok: false; error: string; login?: boolean };

/**
 * "È questo?": collega un codice a barre scansionato a un prodotto del catalogo che non ne ha
 * (tipicamente importato da un sito brand, che non pubblica i codici).
 */
export async function linkBarcode(rawEan: string, slug: string): Promise<LinkBarcodeResult> {
  const { t } = await getActionI18n();
  const user = await getCurrentUser();
  if (!user)
    return {
      ok: false,
      error: t("Accedi per collegare il codice al prodotto.", "Sign in to link the barcode to the product."),
      login: true,
    };
  if (!rateLimit(`link-ean:${user.id}`, 20, 60 * 60_000)) {
    return {
      ok: false,
      error: t("Troppi collegamenti in poco tempo. Riprova più tardi.", "Too many links in a short time. Try again later."),
    };
  }
  const ean = cleanEan(rawEan);
  if (!isValidEan(ean)) return { ok: false, error: t("Codice a barre non valido.", "Invalid barcode.") };

  const taken = await prisma.product.findUnique({
    where: { ean },
    select: { slug: true, stato: true },
  });
  if (taken)
    return taken.stato === "approvata"
      ? { ok: true, slug: taken.slug }
      : { ok: false, error: t("Codice già in verifica.", "This barcode is already being checked.") };

  // Solo prodotti approvati e ancora senza codice: non si sovrascrive mai un codice esistente
  const { count } = await prisma.product.updateMany({
    where: { slug, ean: null, stato: "approvata" },
    data: { ean, eanCollegatoDa: user.id },
  });
  if (count === 0) return { ok: false, error: t("Questo prodotto ha già un codice a barre.", "This product already has a barcode.") };
  return { ok: true, slug };
}
