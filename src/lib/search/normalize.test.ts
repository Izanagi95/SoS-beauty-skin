import { describe, expect, it } from "vitest";
import { normalizeQuery } from "./normalize";

describe("normalizeQuery", () => {
  it("rimuove accenti e maiuscole", () => {
    expect(normalizeQuery("Crème Hydratante")).toBe("creme hydratante");
  });
  it("compatta gli spazi e toglie la punteggiatura", () => {
    expect(normalizeQuery("  La Roche-Posay,   Effaclar!! ")).toBe("la roche-posay effaclar");
  });
});
