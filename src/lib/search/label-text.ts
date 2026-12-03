import { isValidEan } from "@/lib/catalog/ean";
import { normalizeQuery } from "./normalize";

/** Parole frequenti sulle etichette che non aiutano a distinguere un prodotto. */
const NOISE = new Set([
  "ml",
  "gr",
  "oz",
  "ingredients",
  "ingredienti",
  "aqua",
  "water",
  "made",
  "and",
  "the",
  "per",
  "con",
  "spf",
  "pao",
  "lot",
  "exp",
  "www",
  "com",
]);

/**
 * Pulisce il testo letto da OCR o IA: normalizza, toglie numeri, parole di 1-2 lettere
 * (spesso errori di lettura) e parole di servizio. Limita la lunghezza.
 */
export function cleanLabelText(raw: string): string {
  const words = normalizeQuery(raw.slice(0, 2000))
    .split(" ")
    .filter((w) => w.length >= 3 && !/\d/.test(w) && !NOISE.has(w));
  return [...new Set(words)].slice(0, 60).join(" ");
}

/**
 * Codici a barre scritti in cifre nel testo letto (sotto le barre, es. "8 809598 450103"):
 * utili quando le barre sono sfocate ma i numeri si leggono. Solo EAN-8, UPC-A ed EAN-13 validi.
 */
export function findEansInText(raw: string): string[] {
  const out = new Set<string>();
  // Le cifre stampate sotto le barre sono spesso divise in gruppi da spazi
  for (const m of raw.slice(0, 4000).matchAll(/(?<!\d)\d(?:[ \u00a0-]?\d){7,13}(?!\d)/g)) {
    const digits = m[0].replace(/\D/g, "");
    if ([8, 12, 13].includes(digits.length) && isValidEan(digits)) out.add(digits);
  }
  return [...out].slice(0, 3);
}
