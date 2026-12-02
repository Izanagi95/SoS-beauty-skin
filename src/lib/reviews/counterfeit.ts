import { normalizeQuery } from "@/lib/search/normalize";

const KEYWORDS = [
  "falso",
  "falsa",
  "contraffatto",
  "contraffatta",
  "imitazione",
  "non originale",
  "non e originale",
  "scatola diversa",
  "confezione diversa",
  "sigillo rotto",
  "senza sigillo",
  "odore diverso",
  "fake",
  "counterfeit",
];

/** Quante delle recensioni più recenti (max 30) citano possibili contraffazioni. */
export function counterfeitMentions(testi: string[]): number {
  return testi.slice(0, 30).filter((t) => {
    const n = ` ${normalizeQuery(t)} `;
    return KEYWORDS.some((k) => n.includes(` ${k} `));
  }).length;
}

/** Avviso giallo: almeno 2 segnalazioni tra le ultime 30 recensioni. */
export function shouldWarnCounterfeit(testi: string[]): boolean {
  return counterfeitMentions(testi) >= 2;
}
