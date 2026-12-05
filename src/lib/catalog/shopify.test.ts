import { describe, expect, it } from "vitest";
import { cleanTitle, extractIngredients, mapShopifyProduct } from "./shopify";

const site = { nome: "Anua", dominio: "anua.global", paese: "KR" } as const;

describe("mapShopifyProduct", () => {
  it("mappa un singolo prodotto skincare con fonte, immagine e categoria", () => {
    const m = mapShopifyProduct(
      {
        title: "Heartleaf 77 Soothing Toner",
        handle: "heartleaf-77-soothing-toner",
        product_type: "Toner",
        body_html:
          "<p>For sensitive skin.</p><p>Ingredients: Houttuynia Cordata Extract, Water, Glycerin, Butylene Glycol, Betaine</p>",
        variants: [{ price: "21.00" }],
        images: [{ src: "https://cdn.shopify.com/a.jpg?v=1" }],
      },
      site,
    );
    expect(m).toMatchObject({
      nome: "Heartleaf 77 Soothing Toner",
      slug: "anua-heartleaf-77-soothing-toner",
      brand: { nome: "Anua", slug: "anua" },
      categoria: "tonici",
      immagineUrl: "https://cdn.shopify.com/a.jpg?v=1&width=600",
      fonteUrl: "https://anua.global/products/heartleaf-77-soothing-toner",
      senzaProfumo: true,
    });
    expect(m?.tags).toContain("pelle-sensibile");
    expect(m?.ingredienti).toMatch(/^Houttuynia/);
  });

  it("scarta set, omaggi, accessori e prodotti non skincare", () => {
    const base = { handle: "x", variants: [{ price: "10" }] };
    for (const title of [
      "Heartleaf Essential Duo",
      "No.1 Korean Glass Skin Set",
      "Fur Kerying for PDRN Serum Spray Mini",
      "Relief Sun Duo : Original + Aqua-Fresh",
      "Hydration Shampoo",
      "Red Cushion Foundation",
      "[GIFT] PDRN Pink Peptide Serum",
      "DO NOT USE - Deep Cleansing Oil - DO NOT USE",
      "Gipht Service Charge",
    ])
      expect(mapShopifyProduct({ ...base, title }, site), title).toBeNull();
    expect(
      mapShopifyProduct({ ...base, title: "Rich Cream", product_type: "Bundle" }, site),
    ).toBeNull();
    expect(
      mapShopifyProduct(
        { title: "Cream", handle: "cream-free-gift", variants: [{ price: "0.00" }] },
        site,
      ),
    ).toBeNull();
    // Negozio vetrina: prezzi a zero ma prodotto vero
    expect(
      mapShopifyProduct(
        {
          title: "True Water Deep Serum",
          handle: "true-water-deep-serum",
          variants: [{ price: "0" }],
        },
        site,
      ),
    ).not.toBeNull();
  });

  it("riconosce essenze e fiale come sieri", () => {
    const m = mapShopifyProduct(
      { title: "Advanced Snail 96 Mucin Power Essence", handle: "e", variants: [{ price: "25" }] },
      site,
    );
    expect(m?.categoria).toBe("sieri");
  });
});

describe("cleanTitle", () => {
  it("toglie promozioni, emoji e suffissi regionali", () => {
    expect(cleanTitle("[BOGO] Zero-cast Moisturizing Finish Sunscreen")).toBe(
      "Zero-cast Moisturizing Finish Sunscreen",
    );
    expect(cleanTitle("🎁 Dynasty Cream (+ Free Gift) - EU")).toBe("Dynasty Cream");
    expect(cleanTitle("Dynasty Cream 3.38 fl.oz.(100ml)")).toBe("Dynasty Cream");
    expect(cleanTitle("Real Fresh Foam Cleanser Blueberry 5.6 oz /")).toBe(
      "Real Fresh Foam Cleanser Blueberry",
    );
    expect(
      cleanTitle(
        "BEST SELLER ON SALE | mixsoon PDRN Tinted Moisturizer No. 17 Bare 50ml",
        "Mixsoon",
      ),
    ).toBe("PDRN Tinted Moisturizer");
    expect(cleanTitle("TOP 4 | mixsoon Bean Serum 30ml", "Mixsoon")).toBe("Bean Serum");
  });

  it("toglie numero di varianti, pezzi e versione regionale", () => {
    expect(cleanTitle("Sensual Tinted Shine Lip Serum - 6 Colors")).toBe("Sensual Tinted Shine Lip Serum");
    expect(cleanTitle("V10 Hyal Lip Sun Protector (2 colors)")).toBe("V10 Hyal Lip Sun Protector");
    expect(cleanTitle("Snail Repair Intensive BB Cream - 4 Colors (EU/UK Version)")).toBe(
      "Snail Repair Intensive BB Cream",
    );
    expect(cleanTitle("The Solution Mask Sheet 1pc (10 types)")).toBe("The Solution Mask Sheet");
    expect(cleanTitle("Clear Spot Patch (18 Patches)")).toBe("Clear Spot Patch");
    expect(cleanTitle("Perfumed Hand Cream - 5 Types")).toBe("Perfumed Hand Cream");
    expect(cleanTitle("Heartleaf 77 Soothing Toner")).toBe("Heartleaf 77 Soothing Toner");
    expect(cleanTitle("Vitamin C 23 Serum")).toBe("Vitamin C 23 Serum");
  });
});

describe("extractIngredients", () => {
  it("ignora testo che non è una lista INCI", () => {
    expect(
      extractIngredients("<p>Formulated with gentle ingredients: it refines skin</p>"),
    ).toBeNull();
    expect(extractIngredients(null)).toBeNull();
  });
});
