import { normalizeQuery } from "@/lib/search/normalize";
import { nativeBrandName } from "./native-names";

export const SKIN_TYPES = {
  "pelle-grassa": "Pelle grassa",
  "pelle-secca": "Pelle secca",
  "pelle-mista": "Pelle mista",
  "pelle-sensibile": "Pelle sensibile",
  "pelle-acneica": "Pelle a tendenza acneica",
} as const;
export type SkinType = keyof typeof SKIN_TYPES;

const SKIN_KEYWORDS: Record<SkinType, string[]> = {
  "pelle-grassa": ["oily", "grassa", "grasse", "seborrhe", "sebo", "opacizzante", "mattifying", "matifiant"],
  "pelle-secca": ["dry skin", "secca", "seche", "sèche", "very dry", "nutriente", "nourishing"],
  "pelle-mista": ["combination", "mista", "mixte"],
  "pelle-sensibile": ["sensitive", "sensibile", "sensible", "lenitiv", "soothing", "atopic", "atopica"],
  "pelle-acneica": ["acne", "imperfezioni", "imperfection", "blemish", "brufoli", "anti-imperfections"],
};

/** Deduce i tipi di pelle da nome, categorie ed etichette. */
export function detectSkinTypes(...texts: (string | null | undefined)[]): SkinType[] {
  const hay = normalizeQuery(texts.filter(Boolean).join(" ").replace(/[:_-]/g, " "));
  return (Object.keys(SKIN_KEYWORDS) as SkinType[]).filter((t) =>
    SKIN_KEYWORDS[t].some((k) => hay.includes(normalizeQuery(k))),
  );
}

const FRAGRANCE = /\b(parfum|fragrance|profumo|aroma|perfume)\b/i;

/** true = nessuna fragranza tra gli ingredienti, null = ingredienti sconosciuti. */
export function detectFragranceFree(ingredienti: string | null | undefined): boolean | null {
  if (!ingredienti || ingredienti.trim().length < 10) return null;
  return !FRAGRANCE.test(ingredienti);
}

/** Testo indicizzato per la ricerca (con il nome originale della marca, se coreana o giapponese). */
export function buildSearchText(brand: string | null | undefined, nome: string): string {
  return normalizeQuery([brand, nome, nativeBrandName(brand)].filter(Boolean).join(" "));
}
