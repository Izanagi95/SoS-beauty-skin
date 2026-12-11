import { describe, expect, it } from "vitest";
import { matchLf, parseLfList, type LfItem } from "./lookfantastic";

const item = (slug: string, titolo: string): LfItem => ({
  url: `https://www.lookfantastic.it/p/${slug}/1/`,
  titolo,
  prezzo: 10,
  slug,
});

const items = [
  item("cosrx-advanced-snail-96-mucin-power-essence-100ml", "COSRX Advanced Snail 96 Mucin Power essenza idratante 100 ml"),
  item("cosrx-advanced-snail-92-all-in-one-cream-100ml", "COSRX Advanced Snail 92 All in One Cream 100 ml"),
  item("cosrx-sail-mucin-glowing-skin-duo", "COSRX Snail Mucin Glowing Skin Duo"),
  item("cosrx-low-ph-good-morning-gel-cleanser-150ml", "COSRX Low pH Good Morning Gel Cleanser 150 ml"),
];

describe("parseLfList", () => {
  it("legge link, titolo e prezzo di ogni scheda", () => {
    const html = `<product-card-wrapper data-quicklook-url="/p/cosrx-x-100ml/123/"><a data-title="COSRX X &amp; Y 100 ml">
      <span>32,19 €</span><span>35,64 €</span></product-card-wrapper>`;
    expect(parseLfList(html)).toEqual([
      { url: "https://www.lookfantastic.it/p/cosrx-x-100ml/123/", titolo: "COSRX X & Y 100 ml", prezzo: 32.19, slug: "cosrx-x-100ml" },
    ]);
  });
});

describe("matchLf", () => {
  it("trova lo stesso prodotto anche con il formato diverso", () => {
    expect(matchLf("COSRX", "Advanced Snail 96 Mucin Power Essence", items)?.url).toContain("snail-96");
  });
  it("non confonde prodotti con numeri diversi", () => {
    expect(matchLf("COSRX", "Advanced Snail 92 All in One Cream", items)?.url).toContain("snail-92");
    expect(matchLf("COSRX", "Advanced Snail 88 Essence", items)).toBeNull();
  });
  it("non abbina set e cofanetti, né prodotti assenti", () => {
    expect(matchLf("COSRX", "Snail Mucin Glowing Skin", items)).toBeNull();
    expect(matchLf("COSRX", "Full Fit Propolis Light Ampoule", items)).toBeNull();
  });
  it("richiede la marca all'inizio dell'indirizzo", () => {
    expect(matchLf("Anua", "Low pH Good Morning Gel Cleanser", items)).toBeNull();
  });
});
