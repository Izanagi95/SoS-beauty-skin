import { buildSearchText, detectFragranceFree, detectSkinTypes } from "./attributes";
import { productSlug, slugify } from "./slug";

/** Campi richiesti all'API di Open Beauty Facts. */
export const OBF_FIELDS = [
  "code",
  "product_name",
  "product_name_it",
  "brands",
  "categories_tags",
  "labels_tags",
  "ingredients_text",
  "ingredients_text_it",
  "image_front_url",
] as const;

export interface ObfProduct {
  code?: string;
  product_name?: string;
  product_name_it?: string;
  brands?: string;
  categories_tags?: string[];
  labels_tags?: string[];
  ingredients_text?: string;
  ingredients_text_it?: string;
  image_front_url?: string;
}

/** Categorie skincare (tag OBF o parole chiave nel nome). */
const SKINCARE_TAGS = [
  "face",
  "facial",
  "skin-care",
  "skincare",
  "moisturi",
  "serum",
  "cleans",
  "sunscreen",
  "sun-protection",
  "creams",
  "eye-contour",
  "toner",
  "micellar",
  "face-masks",
  "exfoliat",
];
const SKINCARE_NAME = /(crema|siero|serum|detergente|tonico|micellare|maschera|scrub|esfoliante|contorno occhi|solare|spf|moisturi|cleanser|cream|gel viso|fluido|balsamo)/i;
const EXCLUDE = /(shampoo|balsamo capelli|dentifricio|toothpaste|deodorant|deodorante|smalto|nail|rossetto|lipstick|mascara|profumo|eau de|hair)/i;

export const CATEGORY_LABELS: Record<string, string> = {
  detergenti: "Detergenti",
  creme: "Creme e idratanti",
  sieri: "Sieri",
  solari: "Protezione solare",
  maschere: "Maschere ed esfolianti",
  occhi: "Contorno occhi",
  tonici: "Tonici e acque micellari",
  altro: "Altro skincare",
};

export function detectCategory(nome: string, tags: string[]): keyof typeof CATEGORY_LABELS {
  const hay = `${nome} ${tags.join(" ")}`.toLowerCase();
  if (/(solar|spf|sunscreen|sun-)/.test(hay)) return "solari";
  if (/(contorno occhi|eye)/.test(hay)) return "occhi";
  if (/(siero|serum)/.test(hay)) return "sieri";
  if (/(micellar|tonic|toner)/.test(hay)) return "tonici";
  if (/(detergent|cleans|struccante|makeup-remov)/.test(hay)) return "detergenti";
  if (/(maschera|mask|scrub|esfolia|exfoliat|peeling)/.test(hay)) return "maschere";
  if (/(crema|cream|moisturi|idratant|fluido|balm|balsamo|gel)/.test(hay)) return "creme";
  return "altro";
}

export function isSkincare(p: ObfProduct): boolean {
  const nome = p.product_name_it || p.product_name || "";
  const tags = p.categories_tags ?? [];
  if (EXCLUDE.test(nome) || tags.some((t) => EXCLUDE.test(t.replace(/-/g, " ")))) return false;
  return tags.some((t) => SKINCARE_TAGS.some((k) => t.includes(k))) || SKINCARE_NAME.test(nome);
}

export interface MappedProduct {
  ean: string;
  nome: string;
  slug: string;
  brand: { nome: string; slug: string } | null;
  categoria: string;
  ingredienti: string | null;
  immagineUrl: string | null;
  tags: string[];
  senzaProfumo: boolean | null;
  searchText: string;
}

/** Converte un prodotto OBF nel nostro formato; null se incompleto o non skincare. */
export function mapObfProduct(p: ObfProduct): MappedProduct | null {
  const ean = (p.code ?? "").trim();
  const nome = (p.product_name_it || p.product_name || "")
    .replace(/[*_]+/g, " ")
    // Emoji e simboli decorativi presenti in alcuni nomi OBF
    .replace(/[\p{Extended_Pictographic}\u{FE0F}\u{200D}]/gu, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/^\p{Ll}/u, (c) => c.toUpperCase());
  if (!/^\d{8,14}$/.test(ean) || nome.length < 3 || !isSkincare(p)) return null;

  const brandName = (p.brands ?? "").split(",")[0]?.trim() || null;
  const brandSlug = brandName ? slugify(brandName) : "";
  const ingredienti = (p.ingredients_text_it || p.ingredients_text || "").trim() || null;
  const tags = p.categories_tags ?? [];

  return {
    ean,
    nome,
    slug: productSlug(brandName, nome, ean),
    brand: brandName && brandSlug ? { nome: brandName, slug: brandSlug } : null,
    categoria: detectCategory(nome, tags),
    ingredienti,
    immagineUrl: p.image_front_url || null,
    tags: detectSkinTypes(nome, tags.join(" "), (p.labels_tags ?? []).join(" ")),
    senzaProfumo: detectFragranceFree(ingredienti),
    searchText: buildSearchText(brandName, nome),
  };
}
