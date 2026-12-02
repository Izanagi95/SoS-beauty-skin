import { describe, expect, it } from "vitest";
import { buildSearchText, detectFragranceFree, detectSkinTypes } from "./attributes";
import { productSlug, slugify } from "./slug";

describe("detectSkinTypes", () => {
  it("riconosce più tipi da nome e categorie", () => {
    expect(detectSkinTypes("Gel detergente pelle grassa", "en:anti-acne-care")).toEqual([
      "pelle-grassa",
      "pelle-acneica",
    ]);
  });
  it("lavora con testo in inglese e francese", () => {
    expect(detectSkinTypes("Crème peaux sensibles", "sensitive skin")).toContain("pelle-sensibile");
  });
  it("restituisce vuoto se non trova nulla", () => {
    expect(detectSkinTypes("Crema mani")).toEqual([]);
  });
});

describe("detectFragranceFree", () => {
  it("trova il profumo", () => {
    expect(detectFragranceFree("Aqua, Glycerin, Parfum, Linalool")).toBe(false);
  });
  it("senza profumo", () => {
    expect(detectFragranceFree("Aqua, Glycerin, Niacinamide, Panthenol")).toBe(true);
  });
  it("ingredienti sconosciuti", () => {
    expect(detectFragranceFree(null)).toBeNull();
  });
});

describe("slug e testo di ricerca", () => {
  it("slugify", () => {
    expect(slugify("La Roche-Posay Effaclar Duo(+)")).toBe("la-roche-posay-effaclar-duo");
  });
  it("productSlug usa l'EAN", () => {
    expect(productSlug("CeraVe", "Crema idratante", "3337875597197")).toBe("cerave-crema-idratante-597197");
  });
  it("buildSearchText", () => {
    expect(buildSearchText("Avène", "Crème")).toBe("avene creme");
  });
});
