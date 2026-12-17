import { describe, expect, it } from "vitest";
import { awinFeedUrl, cleanDescription, cleanEan, makeMatcher, nameKey, parseCsv, toAwinRows, type AwinRow } from "./awin-feed";

const row = (r: Partial<AwinRow>) => ({ ean: "", brand_name: "", product_name: "", ...r }) as AwinRow;

describe("feed Awin", () => {
  it("legge il CSV con virgolette, virgole e a capo nei campi", () => {
    const t = parseCsv('a,b,c\r\n1,"x, y","riga1\nriga2"\n2,"dice ""ciao""",\n');
    expect(t).toEqual([
      ["a", "b", "c"],
      ["1", "x, y", "riga1\nriga2"],
      ["2", 'dice "ciao"', ""],
    ]);
    expect(toAwinRows(t)[1]).toEqual({ a: "2", b: 'dice "ciao"', c: "" });
  });

  it("costruisce l'URL del feed", () => {
    const u = awinFeedUrl("k/1", ["10", "20"]);
    expect(u).toContain("/apikey/k%2F1/language/it/fid/10,20/columns/aw_product_id,");
    expect(u).toContain("/compression/gzip/");
  });

  it("normalizza nomi ed EAN", () => {
    expect(nameKey("Crème Hydratante 50ml - COSRX!")).toBe("creme hydratante cosrx");
    expect(cleanEan("08809416470009")).toBe("8809416470009");
    expect(cleanEan("123")).toBeNull();
  });

  it("toglie l'HTML dalle descrizioni", () => {
    expect(cleanDescription("<p>Siero leggero&nbsp;per pelli miste.</p><ul><li>Idrata a lungo</li></ul>")).toBe(
      "Siero leggero per pelli miste.\nIdrata a lungo",
    );
    expect(cleanDescription("<p>corta</p>")).toBeNull();
  });

  it("abbina per EAN, poi per marca e nome identici, mai se ambiguo", () => {
    const match = makeMatcher([
      { id: "a", ean: "8809416470009", nome: "Advanced Snail 96 Mucin Power Essence", brand: "COSRX" },
      { id: "b", ean: null, nome: "COSRX Low pH Good Morning Gel Cleanser", brand: "COSRX" },
      { id: "c1", ean: null, nome: "Doppio", brand: "Marca" },
      { id: "c2", ean: null, nome: "Doppio", brand: "Marca" },
    ]);
    expect(match(row({ ean: "8809416470009", brand_name: "Altro", product_name: "x" }))).toBe("a");
    expect(match(row({ brand_name: "Cosrx", product_name: "Low pH Good Morning Gel Cleanser 150ml" }))).toBe("b");
    expect(match(row({ brand_name: "Marca", product_name: "Doppio" }))).toBeNull();
    expect(match(row({ brand_name: "COSRX", product_name: "Low pH Cleanser" }))).toBeNull();
  });
});
