import { describe, expect, it } from "vitest";
import { scoreSpam, textSimilarity } from "./score";

const good =
  "La uso da tre mesi la sera dopo il detergente. Assorbe in fretta, non unge e le zone secche sulle guance sono migliorate. Il tubetto però si rompe vicino al tappo.";

describe("scoreSpam", () => {
  it("una recensione dettagliata ha punteggio basso", () => {
    expect(scoreSpam({ testo: good, altriTesti: [], recensioniUltime24h: 0 }).score).toBeLessThan(0.3);
  });
  it("testo breve e generico", () => {
    const r = scoreSpam({ testo: "Ottimo prodotto, consigliato! Top", altriTesti: [], recensioniUltime24h: 0 });
    expect(r.score).toBeGreaterThanOrEqual(0.6);
    expect(r.motivi).toContain("Testo troppo breve");
  });
  it("link e duplicati", () => {
    const r = scoreSpam({ testo: good + " www.sconti.com", altriTesti: [good], recensioniUltime24h: 0 });
    expect(r.score).toBe(1);
  });
  it("frequenza alta", () => {
    expect(scoreSpam({ testo: good, altriTesti: [], recensioniUltime24h: 6 }).motivi).toContain(
      "Troppe recensioni in 24 ore",
    );
  });
});

describe("textSimilarity", () => {
  it("identici = 1", () => expect(textSimilarity(good, good)).toBe(1));
  it("diversi ≈ 0", () => expect(textSimilarity(good, "Profumo intenso fiori bianchi")).toBeLessThan(0.1));
});
