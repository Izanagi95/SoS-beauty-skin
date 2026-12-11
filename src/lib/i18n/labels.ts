/**
 * Etichette dei dati (tipi di pelle, problemi, categorie, tipi di prodotto) nella lingua giusta.
 * I moduli del catalogo restano in italiano; qui c'è la traduzione inglese.
 */
import { SKIN_TYPES, type SkinType } from "@/lib/catalog/attributes";
import { CONCERNS, type Concern } from "@/lib/catalog/concerns";
import { CATEGORY_LABELS } from "@/lib/catalog/obf";
import { productType } from "@/lib/catalog/product-type";
import type { Lang } from "./locales";

const SKIN_EN: Record<SkinType, string> = {
  "pelle-grassa": "Oily skin",
  "pelle-secca": "Dry skin",
  "pelle-mista": "Combination skin",
  "pelle-sensibile": "Sensitive skin",
  "pelle-acneica": "Acne-prone skin",
};

const CONCERN_EN: Record<Concern, string> = {
  acne: "Acne and blemishes",
  macchie: "Dark spots and radiance",
  rughe: "Wrinkles and anti-ageing",
  sensibile: "Redness and sensitivity",
  pori: "Pores and oil",
  idratazione: "Dryness and barrier",
};

const CATEGORY_EN: Record<string, string> = {
  detergenti: "Cleansers",
  creme: "Creams and moisturisers",
  sieri: "Serums",
  solari: "Sun protection",
  maschere: "Masks and exfoliants",
  occhi: "Eye care",
  tonici: "Toners and micellar waters",
  altro: "Other skincare",
};

/** Tipi di prodotto (vedi product-type.ts): italiano -> inglese */
export const TYPE_EN: Record<string, string> = {
  "Protezione solare": "Sunscreen",
  "Patch occhi": "Eye patches",
  "Contorno occhi": "Eye care",
  Labbra: "Lips",
  "Corpo e mani": "Body and hands",
  Struccante: "Makeup remover",
  "Acqua micellare": "Micellar water",
  Detergente: "Cleanser",
  "Maschera in tessuto": "Sheet mask",
  "Maschera notte": "Sleeping mask",
  Maschera: "Mask",
  Esfoliante: "Exfoliant",
  "Dischetti tonici": "Toner pads",
  Tonico: "Toner",
  Fiala: "Ampoule",
  Essenza: "Essence",
  Siero: "Serum",
  "BB cream": "BB cream",
  Cushion: "Cushion",
  "Spray viso": "Face mist",
  "Olio viso": "Face oil",
  Emulsione: "Emulsion",
  "Gel idratante": "Gel moisturiser",
  Balsamo: "Balm",
  Crema: "Cream",
};

const isEn = (lang: Lang) => lang === "en";

export const skinTypeLabel = (id: string, lang: Lang) =>
  isEn(lang) ? (SKIN_EN[id as SkinType] ?? id) : (SKIN_TYPES[id as SkinType] ?? id);

/** [id, etichetta] di tutti i tipi di pelle, nell'ordine di SKIN_TYPES */
export const skinTypeEntries = (lang: Lang) =>
  (Object.keys(SKIN_TYPES) as SkinType[]).map((id) => [id, skinTypeLabel(id, lang)] as const);

export const concernLabel = (id: Concern, lang: Lang) => (isEn(lang) ? CONCERN_EN[id] : CONCERNS[id].label);

export const concernEntries = (lang: Lang) =>
  (Object.keys(CONCERNS) as Concern[]).map((id) => [id, concernLabel(id, lang)] as const);

export const categoryLabel = (id: string, lang: Lang) =>
  isEn(lang) ? (CATEGORY_EN[id] ?? id) : (CATEGORY_LABELS[id] ?? id);

export const categoryEntries = (lang: Lang) =>
  Object.keys(CATEGORY_LABELS).map((id) => [id, categoryLabel(id, lang)] as const);

/** Tipo di prodotto letto dal nome, nella lingua data */
export function productTypeLabel(nome: string, lang: Lang): string | null {
  const it = productType(nome);
  return it && isEn(lang) ? (TYPE_EN[it] ?? it) : it;
}
