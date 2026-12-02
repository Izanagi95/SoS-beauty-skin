import { describe, expect, it } from "vitest";
import { affiliateUrl, getStore, storeSearchUrl } from "./stores";

describe("link ai negozi", () => {
  it("costruisce l'URL di ricerca", () => {
    expect(storeSearchUrl(getStore("douglas")!, "crema & siero")).toBe(
      "https://www.douglas.it/it/search?q=crema%20%26%20siero",
    );
  });
  it("senza publisher ID il link resta diretto", () => {
    expect(affiliateUrl("https://x.it", getStore("yesstyle"), "")).toBe("https://x.it");
  });
  it("con publisher ID usa il deep link Awin", () => {
    const u = new URL(affiliateUrl("https://x.it/p?a=1", getStore("yesstyle"), "123"));
    expect(u.host).toBe("www.awin1.com");
    expect(u.searchParams.get("awinmid")).toBe("25699");
    expect(u.searchParams.get("ued")).toBe("https://x.it/p?a=1");
  });
  it("negozi senza Awin non vengono avvolti", () => {
    expect(affiliateUrl("https://x.it", getStore("douglas"), "123")).toBe("https://x.it");
  });
});
