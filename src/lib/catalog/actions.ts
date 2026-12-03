"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth/session";
import { prisma } from "@/lib/db/prisma";
import { publicUrl, saveFile, UploadError } from "@/lib/storage";
import { rateLimit } from "@/lib/security";
import { buildSearchText, detectFragranceFree, detectSkinTypes } from "./attributes";
import { cleanEan, isValidEan } from "./ean";
import { detectCategory } from "./obf";
import { productSlug, slugify } from "./slug";

export interface AddProductState {
  error?: string;
  fieldErrors?: Partial<Record<"nome" | "brand" | "ean" | "fronte" | "retro", string>>;
}

const schema = z.object({
  nome: z.string().trim().min(3, "Nome troppo corto").max(150),
  brand: z.string().trim().min(2, "Indica il brand").max(80),
  ean: z
    .string()
    .transform(cleanEan)
    .refine((v) => v === "" || isValidEan(v), "Codice a barre non valido"),
  ingredienti: z.string().trim().max(5000).optional(),
});

export async function addProduct(_: AddProductState, form: FormData): Promise<AddProductState> {
  const user = await getCurrentUser();
  if (!user) return { error: "Devi accedere per aggiungere un prodotto." };

  if (!rateLimit(`product:${user.id}`, 10, 60 * 60_000)) {
    return { error: "Hai aggiunto troppi prodotti in poco tempo. Riprova più tardi." };
  }

  const parsed = schema.safeParse({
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
    return { fieldErrors: { fronte: "Serve la foto frontale" } };
  if (!(retro instanceof File) || retro.size === 0)
    return { fieldErrors: { retro: "Serve la foto del retro" } };

  if (d.ean) {
    const exists = await prisma.product.findUnique({ where: { ean: d.ean } });
    if (exists) {
      if (exists.stato === "approvata") redirect(`/prodotto/${exists.slug}`);
      return { error: "Questo prodotto è già stato segnalato ed è in attesa di verifica." };
    }
  }

  let fronteKey: string;
  let retroKey: string;
  try {
    fronteKey = await saveFile("prodotti", fronte, user.id);
    retroKey = await saveFile("prodotti", retro, user.id);
  } catch (e) {
    if (e instanceof UploadError) return { error: e.message };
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

  redirect("/profilo?prodotto=1");
}

export type LinkBarcodeResult =
  { ok: true; slug: string } | { ok: false; error: string; login?: boolean };

/**
 * "È questo?": collega un codice a barre scansionato a un prodotto del catalogo che non ne ha
 * (tipicamente importato da un sito brand, che non pubblica i codici).
 */
export async function linkBarcode(rawEan: string, slug: string): Promise<LinkBarcodeResult> {
  const user = await getCurrentUser();
  if (!user)
    return { ok: false, error: "Accedi per collegare il codice al prodotto.", login: true };
  if (!rateLimit(`link-ean:${user.id}`, 20, 60 * 60_000)) {
    return { ok: false, error: "Troppi collegamenti in poco tempo. Riprova più tardi." };
  }
  const ean = cleanEan(rawEan);
  if (!isValidEan(ean)) return { ok: false, error: "Codice a barre non valido." };

  const taken = await prisma.product.findUnique({
    where: { ean },
    select: { slug: true, stato: true },
  });
  if (taken)
    return taken.stato === "approvata"
      ? { ok: true, slug: taken.slug }
      : { ok: false, error: "Codice già in verifica." };

  // Solo prodotti approvati e ancora senza codice: non si sovrascrive mai un codice esistente
  const { count } = await prisma.product.updateMany({
    where: { slug, ean: null, stato: "approvata" },
    data: { ean, eanCollegatoDa: user.id },
  });
  if (count === 0) return { ok: false, error: "Questo prodotto ha già un codice a barre." };
  return { ok: true, slug };
}
