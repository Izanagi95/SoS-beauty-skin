import { describe, expect, it } from "vitest";
import { buildSummaryPrompt, llmSummarySchema, validateSummary, type ReviewForSummary } from "./summary";

const reviews: ReviewForSummary[] = [
  { id: "r1", voto: 5, testo: "Idrata bene", mesiUtilizzo: 1, verificata: true },
  { id: "r2", voto: 4, testo: "Idrata, ma il tappo si rompe", mesiUtilizzo: 4, verificata: false },
  { id: "r3", voto: 2, testo: "Dopo 6 mesi mi ha irritato", mesiUtilizzo: 6, verificata: true },
];

describe("validateSummary", () => {
  it("scarta i punti senza fonti reali e conta le fonti uniche", () => {
    const raw = llmSummarySchema.parse({
      pro: [
        { testo: "Idrata bene", fonti: ["r1", "r2", "r2"] },
        { testo: "Profumo delizioso", fonti: ["inventato"] },
      ],
      contro: [{ testo: "Tappo fragile", fonti: ["r2"] }],
      difetti_lungo_termine: [
        { testo: "Irritazione dopo mesi", fonti: ["r3"] },
        { testo: "Si separa", fonti: ["r1"] },
      ],
    });
    expect(validateSummary(raw, reviews)).toEqual({
      pro: [{ testo: "Idrata bene", n: 2 }],
      contro: [{ testo: "Tappo fragile", n: 1 }],
      // r1 ha solo 1 mese d'uso: non conta come difetto a lungo termine
      difetti: [{ testo: "Irritazione dopo mesi", n: 1 }],
    });
  });

  it("limita a 3 punti ordinati per fonti", () => {
    const raw = llmSummarySchema.parse({
      pro: [
        { testo: "aaa", fonti: ["r1"] },
        { testo: "bbb", fonti: ["r1", "r2", "r3"] },
        { testo: "ccc", fonti: ["r1", "r2"] },
        { testo: "ddd", fonti: ["r3"] },
      ],
      contro: [],
      difetti_lungo_termine: [],
    });
    expect(validateSummary(raw, reviews).pro.map((p) => p.testo)).toEqual(["bbb", "ccc", "aaa"]);
  });

  it("rifiuta JSON malformato", () => {
    expect(llmSummarySchema.safeParse({ pro: "x" }).success).toBe(false);
  });
});

describe("buildSummaryPrompt", () => {
  it("include id e testo delle recensioni", () => {
    const p = buildSummaryPrompt("Crema X", reviews);
    expect(p).toContain('"id":"r3"');
    expect(p).toContain("Crema X");
  });
});
