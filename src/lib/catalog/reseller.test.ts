import { describe, expect, it } from "vitest";
import { filterListLinks, groupPopularity, parseListPopularity, productKey } from "./reseller";

describe("parseListPopularity", () => {
  it("legge recensioni e stelle di ogni prodotto della lista", () => {
    const item = (pid: number, width: number, count: string) =>
      `<a class="_20EZDa_itemContainer MuiBox-root" href="/en/x/info.html/pid.${pid}"><div class="_20EZDa_itemTitle">X</div>` +
      `<div class="icon kor15q_ratingRow"><span class="icon kor15q_colored" style="width:${width}px"></span></div>` +
      `<span class="kor15q_newReviewCount _2dR5sG_reviewCount">${count}</span></a>`;
    const pop = parseListPopularity(`<div>${item(1, 95, "3,168")}${item(2, 88, "40")}<a class="_20EZDa_itemContainer" href="/en/y/info.html/pid.3"></a></div>`);
    expect(pop.get("1")).toEqual({ recensioni: 3168, voto: 4.8 });
    expect(pop.get("2")).toEqual({ recensioni: 40, voto: 4.4 });
    expect(pop.has("3")).toBe(false); // nessuna recensione: niente popolarità
  });

  it("per un prodotto in più formati tiene il più recensito", () => {
    const pop = new Map([
      ["1", { recensioni: 3168, voto: 4.8 }],
      ["2", { recensioni: 256, voto: 4.7 }],
    ]);
    expect(groupPopularity(["2", "1", "9"], pop)).toEqual({ recensioni: 3168, voto: 4.8 });
    expect(groupPopularity(["9"], pop)).toBeNull();
  });
});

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
    expect(out[0].pids).toEqual(["1", "2"]); // il formato mini conta per la popolarità
  });

  it("marche con simboli nel nome: I'm From, Su:m37", () => {
    expect(filterListLinks([h("im-from-honey-mask-120g", 1), h("cosrx-x", 2)], ["I'm From"])).toHaveLength(1);
    expect(filterListLinks([h("sum37-time-energy-cream", 1)], ["Su:m37"])).toHaveLength(1);
  });

  it("se nessun link porta il nome della marca li tiene tutti", () => {
    expect(filterListLinks([h("whoo-gongjinhyang-cream", 1), h("whoo-bichup-serum", 2)], ["The History of Whoo"])).toHaveLength(2);
  });
});

describe("prezzi dalla pagina elenco", () => {
  it("prende il prezzo attuale in euro, non quello pieno", async () => {
    const { parseListPrices } = await import("./reseller");
    const html =
      '<a class="x itemContainer" href="/en/a/info.html/pid.1"><span>18,09 €</span><span>26,08 €</span></a>' +
      '<a class="x itemContainer" href="/en/b/info.html/pid.2"><span>1.234,50 €</span></a>' +
      '<a class="x itemContainer" href="/en/c/info.html/pid.3"><span>US$19.99</span></a>';
    expect([...parseListPrices(html)]).toEqual([["1", 18.09], ["2", 1234.5]]);
  });
});

describe("dettagli della pagina prodotto YesStyle", () => {
  it("prende benefici e ingredienti dalle sezioni della pagina", async () => {
    const { parseYesStyleDetails } = await import("./reseller");
    const html =
      '<h4 class="x_title">Features</h4><div><p>Benefits:</p><p>Calms &amp; soothes sensitive skin.</p></div>' +
      '<h4 class="x_title">Major Ingredients</h4><div><p>Water, Glycerin, Panthenol, Allantoin</p>' +
      "<p>Ingredients subject to change at manufacturer&#x27;s discretion.</p></div>" +
      '<h4 class="x_title">Details</h4><div>Imported from Korea</div>';
    expect(parseYesStyleDetails(html)).toEqual({
      descrizione: "Benefits:\nCalms & soothes sensitive skin.",
      ingredienti: "Water, Glycerin, Panthenol, Allantoin",
    });
  });
});
