import { describe, expect, it } from "vitest";
import { concernPgRegex, matchesConcern } from "./concerns";

describe("problemi della pelle", () => {
  it("riconosce gli attivi tipici", () => {
    expect(matchesConcern("acne", "COSRX BHA Blackhead Power Liquid")).toBe(true);
    expect(matchesConcern("macchie", "Niacinamide 10% + TXA 4% Serum")).toBe(true);
    expect(matchesConcern("rughe", "The Retinol 0.5 Oil")).toBe(true);
    expect(matchesConcern("sensibile", "Centella Blemish Cream")).toBe(true);
    expect(matchesConcern("idratazione", "Aqua, Sodium Hyaluronate, Ceramide NP")).toBe(true);
  });
  it("non prende parole che contengono la sigla", () => {
    expect(matchesConcern("acne", "Bhava herbal toner")).toBe(false);
  });
  it("in Postgres usa \\y come confine di parola", () => {
    expect(concernPgRegex("acne")).toContain("\\ybha\\y");
  });
});
