/**
 * Problemi della pelle: un prodotto ci rientra se nome, ingredienti o descrizione contengono
 * le parole o gli attivi tipici (in inglese e in italiano, come li scrivono i siti).
 * Solo alternative semplici, così la stessa espressione vale in JavaScript e in Postgres (operatore ~*).
 */
export const CONCERNS = {
  acne: {
    label: "Acne e imperfezioni",
    re: "acne|blemish|pimple|brufol|imperfezion|salicylic|salicilic|\\bbha\\b|tea tree|azelaic|azelaico",
  },
  macchie: {
    label: "Macchie e luminosità",
    re: "dark spot|macchi|discolorat|brighten|illumin|niacinamide|arbutin|tranexamic|txa|vitamin c|vitamina c|ascorbic|glutathione|whitening",
  },
  rughe: {
    label: "Rughe e anti-età",
    re: "wrinkle|rughe|anti-ag|antiag|anti-et|retinol|retinal|bakuchiol|peptide|collagen|collagene|firming|lifting|elastic",
  },
  sensibile: {
    label: "Arrossamenti e sensibilità",
    re: "centella|cica|madecass|panthenol|pantenolo|soothing|lenit|calming|redness|rossor|heartleaf|houttuynia|mugwort|artemisia|sensitive|sensibil",
  },
  pori: {
    label: "Pori e sebo",
    re: "pore|pori|sebum|sebo|oil control|blackhead|punti neri|clay|argilla|charcoal",
  },
  idratazione: {
    label: "Secchezza e barriera",
    re: "hyaluron|ialuron|ceramide|squalane|barrier|barriera|moistur|idrat|hydrat|dryness|secchezz",
  },
} as const;

export type Concern = keyof typeof CONCERNS;

export const isConcern = (v: unknown): v is Concern => typeof v === "string" && v in CONCERNS;

/** Lo stesso controllo della ricerca, in JavaScript (per i test). */
export function matchesConcern(c: Concern, text: string): boolean {
  return new RegExp(CONCERNS[c].re, "i").test(text);
}

/** L'espressione per Postgres: lì il confine di parola si scrive \\y (\\b è il backspace). */
export const concernPgRegex = (c: Concern) => CONCERNS[c].re.replaceAll("\\b", "\\y");
