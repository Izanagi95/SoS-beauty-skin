import { describe, expect, it } from "vitest";
import { RULES_LABELS } from "@/lib/catalog/product-type";
import { TYPE_EN, categoryLabel, concernLabel, productTypeLabel, skinTypeLabel } from "./labels";

describe("etichette in inglese", () => {
  it("traduce", () => {
    expect(productTypeLabel("Snail Mucin Essence", "en")).toBe("Essence");
    expect(productTypeLabel("Snail Mucin Essence", "it")).toBe("Essenza");
    expect(skinTypeLabel("pelle-grassa", "en")).toBe("Oily skin");
    expect(concernLabel("acne", "en")).toBe("Acne and blemishes");
    expect(categoryLabel("sieri", "en")).toBe("Serums");
  });
  it("ogni tipo di prodotto ha la traduzione", () => {
    for (const l of RULES_LABELS) expect(TYPE_EN[l], l).toBeTruthy();
  });
});
