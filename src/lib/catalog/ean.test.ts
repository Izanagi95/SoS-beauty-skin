import { describe, expect, it } from "vitest";
import { cleanEan, isValidEan } from "./ean";

describe("EAN", () => {
  it("valida EAN-13 corretti", () => {
    expect(isValidEan("3337875597197")).toBe(true);
    expect(isValidEan("4006381333931")).toBe(true);
  });
  it("valida EAN-8", () => {
    expect(isValidEan("96385074")).toBe(true);
  });
  it("rifiuta cifra di controllo errata o lunghezze strane", () => {
    expect(isValidEan("3337875597198")).toBe(false);
    expect(isValidEan("12345")).toBe(false);
  });
  it("pulisce spazi e trattini", () => {
    expect(cleanEan(" 3337-8755 97197 ")).toBe("3337875597197");
  });
});
