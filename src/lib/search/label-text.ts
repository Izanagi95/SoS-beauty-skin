import { normalizeQuery } from "./normalize";

/** Parole frequenti sulle etichette che non aiutano a distinguere un prodotto. */
const NOISE = new Set([
  "ml", "gr", "oz", "ingredients", "ingredienti", "aqua", "water", "made", "and", "the",
  "per", "con", "spf", "pao", "lot", "exp", "www", "com",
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
