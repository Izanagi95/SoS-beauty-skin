import { describe, expect, it } from "vitest";
import { largeImageUrl } from "./large-image";

describe("largeImageUrl", () => {
  it("chiede la versione grande dove il sito la offre", () => {
    expect(largeImageUrl("https://cdn.shopify.com/a.jpg?v=1&width=600")).toBe(
      "https://cdn.shopify.com/a.jpg?v=1&width=1600",
    );
    expect(largeImageUrl("https://images.openbeautyfacts.org/images/products/1/front_it.12.400.jpg")).toBe(
      "https://images.openbeautyfacts.org/images/products/1/front_it.12.full.jpg",
    );
    expect(largeImageUrl("https://d1flfk77wl2xk4.cloudfront.net/Assets/50/436/M_p0177743650.jpg")).toBe(
      "https://d1flfk77wl2xk4.cloudfront.net/Assets/50/436/xl_p0177743650.jpg",
    );
    expect(largeImageUrl("https://d1flfk77wl2xk4.cloudfront.net/Assets/36/459/l_p0056845936.png")).toBe(
      "https://d1flfk77wl2xk4.cloudfront.net/Assets/36/459/xl_p0056845936.png",
    );
  });

  it("lascia com'è tutto il resto", () => {
    expect(largeImageUrl("https://example.com/x.jpg")).toBe("https://example.com/x.jpg");
    expect(largeImageUrl("/uploads/x.jpg")).toBe("/uploads/x.jpg");
  });
});
