import { describe, expect, it } from "vitest";
import { detectCategory, mapObfProduct } from "./obf";

describe("mapObfProduct", () => {
  it("mappa un prodotto skincare completo", () => {
    const m = mapObfProduct({
      code: "3337875597197",
      product_name: "Moisturising Cream",
      product_name_it: "Crema idratante pelle secca",
      brands: "CeraVe, L'Oréal",
      categories_tags: ["en:face-creams"],
      ingredients_text: "Aqua, Glycerin, Ceramide NP, Niacinamide",
      image_front_url: "https://images.openbeautyfacts.org/x.jpg",
    });
    expect(m).toMatchObject({
      ean: "3337875597197",
      nome: "Crema idratante pelle secca",
      slug: "cerave-crema-idratante-pelle-secca-597197",
      brand: { nome: "CeraVe", slug: "cerave" },
      categoria: "creme",
      tags: ["pelle-secca"],
      senzaProfumo: true,
      searchText: "cerave crema idratante pelle secca",
    });
  });

  it("ripulisce asterischi e maiuscola iniziale", () => {
    expect(mapObfProduct({ code: "12345670", product_name: "*crema * viso*" })?.nome).toBe("Crema viso");
  });

  it("toglie le emoji dal nome", () => {
    expect(mapObfProduct({ code: "12345670", product_name: "❤️Belif Moisturizing Bomb" })?.nome).toBe(
      "Belif Moisturizing Bomb",
    );
  });

  it("scarta prodotti non skincare", () => {
    expect(
      mapObfProduct({ code: "12345678", product_name: "Shampoo ristrutturante", categories_tags: ["en:shampoos"] }),
    ).toBeNull();
  });

  it("scarta EAN o nomi non validi", () => {
    expect(mapObfProduct({ code: "abc", product_name: "Crema viso" })).toBeNull();
    expect(mapObfProduct({ code: "12345678", product_name: "" })).toBeNull();
  });
});

describe("detectCategory", () => {
  it("solari prima di creme", () => {
    expect(detectCategory("Crema solare SPF 50", [])).toBe("solari");
  });
  it("sieri", () => {
    expect(detectCategory("Siero vitamina C", [])).toBe("sieri");
  });
});
