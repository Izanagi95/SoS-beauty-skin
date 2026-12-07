import { describe, expect, it } from "vitest";
import { findLdProduct, ldBarcode, mapLdProduct } from "./jsonld";

const site = { nome: "Bioré", dominio: "us.biore.com", paese: "JP" } as const;
const page = (ld: unknown) =>
  `<html><head><script type="application/ld+json">{"@type":"Organization","name":"Kao"}</script>
   <script type="application/ld+json">${JSON.stringify(ld)}</script></head></html>`;

describe("findLdProduct", () => {
  it("trova il Product anche dentro @graph e ignora i blocchi malformati", () => {
    const html =
      `<script type="application/ld+json">{ rotto</script>` +
      page({ "@graph": [{ "@type": "WebPage" }, { "@type": "Product", name: "Pore Scrub" }] });
    expect(findLdProduct(html)?.name).toBe("Pore Scrub");
    expect(findLdProduct("<html></html>")).toBeNull();
  });
});

describe("ldBarcode", () => {
  it("usa gtin o uno SKU che è un codice a barre valido", () => {
    expect(ldBarcode({ gtin: "019100169890" })).toBe("019100169890");
    expect(ldBarcode({ sku: "0195106521655" })).toBe("0195106521655");
    expect(ldBarcode({ sku: "cafe24_abc_1_15" })).toBeNull();
    expect(ldBarcode({ gtin13: "1234567890123" })).toBeNull(); // cifra di controllo errata
  });
});

describe("mapLdProduct", () => {
  it("mappa il prodotto con codice a barre, immagine e sito di origine", () => {
    const m = mapLdProduct(
      {
        "@type": "Product",
        name: "Blemish-Fighting Ice Cleanser",
        gtin: "019100169890",
        image: ["//cdn.biore.com/a.png"],
        description: "For oily skin",
      },
      "https://us.biore.com/products/biore-blemish-fighting-ice-cleanser",
      site,
    );
    expect(m).toMatchObject({
      nome: "Blemish-Fighting Ice Cleanser",
      ean: "019100169890",
      immagineUrl: "https://cdn.biore.com/a.png",
      categoria: "detergenti",
      fonteUrl: "https://us.biore.com/products/biore-blemish-fighting-ice-cleanser",
      brand: { nome: "Bioré", slug: "biore" },
    });
    expect(m?.tags).toContain("pelle-grassa");
  });

  it("scarta set e prodotti corpo", () => {
    expect(mapLdProduct({ name: "Regenerating Set ($230 Value)" }, "u", site)).toBeNull();
    expect(mapLdProduct({ name: "Body Wash Charcoal" }, "u", site)).toBeNull();
  });
});

describe("sameBrand", () => {
  it("riconosce la marca scritta in modo diverso", async () => {
    const { sameBrand } = await import("./jsonld");
    expect(sameBrand("Realbarrier", /^(real-barrier|real-barrier)$/i)).toBe(true);
    expect(sameBrand("Some By Mi", /^some ?by ?mi$/i)).toBe(true);
    expect(sameBrand("Clé de Peau Beauté", /^(cle-de-peau-beaute)$/i)).toBe(true);
    expect(sameBrand("COSRX", /^(real-barrier)$/i)).toBe(false);
  });
});
