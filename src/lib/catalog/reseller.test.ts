import { describe, expect, it } from "vitest";
import { filterListLinks, productKey } from "./reseller";

const h = (slug: string, pid: number) => `/en/${slug}/info.html/pid.${pid}`;

describe("productKey", () => {
  it("toglie formato, mini/jumbo e anno", () => {
    expect(productKey("aestura-ato-barrier-365-cream-80ml")).toBe("aestura-ato-barrier-365-cream");
    expect(productKey("aestura-ato-barrier-365-cream-mini-45ml")).toBe("aestura-ato-barrier-365-cream");
    expect(productKey("aestura-ato-barrier-365-hydro-essence-jumbo-2024-renewal-200ml")).toBe(
      "aestura-ato-barrier-365-hydro-essence",
    );
    expect(productKey("aestura-ato-barrier-365-cream-mist-120ml")).toBe("aestura-ato-barrier-365-cream-mist");
  });
});

describe("filterListLinks", () => {
  it("tiene la marca, un formato per prodotto, niente set né altre marche", () => {
    const out = filterListLinks(
      [
        h("aestura-ato-barrier-365-cream-80ml", 1),
        h("aestura-ato-barrier-365-cream-mini-45ml", 2),
        h("aestura-ato-barrier-365-cream-80ml", 1),
        h("aestura-ato-barrier-365-hydro-soothing-cream-2pcs-bundle-set-2024", 3),
        h("cosrx-advanced-snail-96-mucin-power-essence-100ml", 4),
        h("aestura-theracne-365-active-serum-30ml", 5),
      ],
      ["Aestura", "aestura"],
    );
    expect(out.map((x) => x.pid)).toEqual(["1", "5"]);
  });

  it("marche con simboli nel nome: I'm From, Su:m37", () => {
    expect(filterListLinks([h("im-from-honey-mask-120g", 1), h("cosrx-x", 2)], ["I'm From"])).toHaveLength(1);
    expect(filterListLinks([h("sum37-time-energy-cream", 1)], ["Su:m37"])).toHaveLength(1);
  });

  it("se nessun link porta il nome della marca li tiene tutti", () => {
    expect(filterListLinks([h("whoo-gongjinhyang-cream", 1), h("whoo-bichup-serum", 2)], ["The History of Whoo"])).toHaveLength(2);
  });
});
