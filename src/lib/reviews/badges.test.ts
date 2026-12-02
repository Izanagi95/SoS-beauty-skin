import { describe, expect, it } from "vitest";
import { computeBadges, computePoints } from "./badges";

describe("punti e badge", () => {
  it("utente nuovo", () => {
    const s = { recensioniApprovate: 0, recensioniVerificate: 0, prodottiAggiunti: 0 };
    expect(computePoints(s)).toBe(0);
    expect(computeBadges(s)).toEqual([]);
  });
  it("utente attivo", () => {
    const s = { recensioniApprovate: 5, recensioniVerificate: 1, prodottiAggiunti: 3 };
    expect(computePoints(s)).toBe(5 * 10 + 20 + 15);
    expect(computeBadges(s)).toEqual([
      "prima-recensione",
      "recensore",
      "acquisto-verificato",
      "esploratore",
    ]);
  });
});
