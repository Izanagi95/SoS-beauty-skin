import { normalizeQuery } from "@/lib/search/normalize";

export interface SpamInput {
  testo: string;
  /** Testi delle altre recensioni dello stesso prodotto */
  altriTesti: string[];
  /** Recensioni dello stesso utente nelle ultime 24 ore */
  recensioniUltime24h: number;
}

export interface SpamResult {
  /** 0 = pulito, 1 = quasi certamente spam */
  score: number;
  motivi: string[];
}

const GENERIC = [
  "ottimo prodotto",
  "prodotto ottimo",
  "consigliato",
  "lo consiglio",
  "bellissimo",
  "fantastico",
  "perfetto",
  "super",
  "top",
  "buono",
  "mi piace",
  "spedizione veloce",
  "arrivato in tempo",
];

function words(t: string): string[] {
  return normalizeQuery(t)
    .split(" ")
    .filter((w) => w.length > 2);
}

/** Similarità di Jaccard tra gli insiemi di parole (0..1). */
export function textSimilarity(a: string, b: string): number {
  const A = new Set(words(a));
  const B = new Set(words(b));
  if (!A.size || !B.size) return 0;
  let inter = 0;
  for (const w of A) if (B.has(w)) inter++;
  return inter / (A.size + B.size - inter);
}

export function scoreSpam(input: SpamInput): SpamResult {
  const motivi: string[] = [];
  let score = 0;
  const norm = normalizeQuery(input.testo);
  const w = words(input.testo);

  // Solo stelle, senza testo: recensione veloce, non un segnale di spam
  if (norm.trim() && w.length < 8) {
    score += 0.35;
    motivi.push("Testo troppo breve");
  }

  const genericHits = GENERIC.filter((g) => norm.includes(g)).length;
  if (genericHits >= 2 && w.length < 15) {
    score += 0.3;
    motivi.push("Testo generico, senza dettagli sull'uso");
  }

  if (/(https?:\/\/|www\.|\.com\b|codice sconto|coupon|whatsapp|telegram)/i.test(input.testo)) {
    score += 0.5;
    motivi.push("Contiene link o promozioni");
  }

  const letters = input.testo.replace(/[^A-Za-z]/g, "");
  if (letters.length > 20 && letters.replace(/[^A-Z]/g, "").length / letters.length > 0.6) {
    score += 0.15;
    motivi.push("Quasi tutto in maiuscolo");
  }

  if (input.altriTesti.some((t) => textSimilarity(t, input.testo) > 0.8)) {
    score += 0.5;
    motivi.push("Quasi identica a un'altra recensione");
  }

  if (input.recensioniUltime24h >= 5) {
    score += 0.4;
    motivi.push("Troppe recensioni in 24 ore");
  } else if (input.recensioniUltime24h >= 3) {
    score += 0.15;
    motivi.push("Molte recensioni in 24 ore");
  }

  return { score: Math.min(1, Math.round(score * 100) / 100), motivi };
}
