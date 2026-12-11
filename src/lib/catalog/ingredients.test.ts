import { describe, expect, it } from "vitest";
import { explainIngredients } from "./ingredients";

describe("ingredienti spiegati", () => {
  it("riconosce gli attivi e mette gli avvisi in fondo", () => {
    const r = explainIngredients("Aqua, Parfum, Niacinamide, Sodium Hyaluronate, Centella Asiatica Extract, Linalool");
    expect(r.map((i) => i.nome)).toEqual([
      "Niacinamide",
      "Acido ialuronico",
      "Centella asiatica",
      "Profumo",
      "Allergeni del profumo",
    ]);
  });
  it("niente per liste vuote o sconosciute", () => {
    expect(explainIngredients(null)).toEqual([]);
    expect(explainIngredients("Aqua, Butylene Glycol")).toEqual([]);
  });
  it("non confonde parole simili", () => {
    expect(explainIngredients("Ureaxyz, Retinolos").map((i) => i.nome)).toEqual([]);
  });
});
