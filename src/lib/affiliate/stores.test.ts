import { describe, expect, it } from "vitest";
import { affiliateUrl, getStore, storeFor, storeSearchUrl, type Store } from "./stores";

const keys = (awin = "", cj = "") => ({ awinPublisherId: awin, cjPublisherId: cj });

describe("link ai negozi", () => {
  it("costruisce l'URL di ricerca", () => {
    expect(storeSearchUrl(getStore("douglas")!, "crema & siero")).toBe(
      "https://www.douglas.it/it/search?q=crema%20%26%20siero",
    );
  });
  it("senza publisher ID il link resta diretto", () => {
    expect(affiliateUrl("https://x.it", getStore("yesstyle"), keys())).toBe("https://x.it");
  });
  it("con publisher ID usa il deep link Awin", () => {
    const u = new URL(affiliateUrl("https://x.it/p?a=1", getStore("yesstyle"), keys("123")));
    expect(u.host).toBe("www.awin1.com");
    expect(u.searchParams.get("awinmid")).toBe("25699");
    expect(u.searchParams.get("ued")).toBe("https://x.it/p?a=1");
  });
  it("negozi senza ID della rete non vengono avvolti", () => {
    expect(affiliateUrl("https://x.it", getStore("douglas"), keys("123", "9"))).toBe("https://x.it");
  });
  it("con CJ usa il deep link CJ", () => {
    const store: Store = { ...getStore("notino")!, cjAdvertiserLinkId: "555" };
    const u = new URL(affiliateUrl("https://www.notino.it/p/", store, keys("", "777")));
    expect(u.pathname).toBe("/click-777-555");
    expect(u.searchParams.get("url")).toBe("https://www.notino.it/p/");
  });
  it("senza accordo diretto usa Skimlinks o Sovrn, ma solo per i negozi della whitelist", () => {
    const sk = new URL(affiliateUrl("https://www.douglas.it/p/1", getStore("douglas"), { ...keys(), skimlinksId: "42X" }));
    expect(sk.host).toBe("go.skimresources.com");
    expect(sk.searchParams.get("id")).toBe("42X");
    expect(sk.searchParams.get("url")).toBe("https://www.douglas.it/p/1");
    const sv = new URL(affiliateUrl("https://www.douglas.it/p/1", getStore("douglas"), { ...keys(), sovrnKey: "k" }));
    expect(sv.host).toBe("redirect.viglink.com");
    expect(affiliateUrl("https://altro.it", undefined, { ...keys(), skimlinksId: "42X" })).toBe("https://altro.it");
    // L'accordo diretto ha la precedenza
    expect(new URL(affiliateUrl("https://x.it", getStore("yesstyle"), { ...keys("1"), skimlinksId: "42X" })).host).toBe("www.awin1.com");
  });
  it("riconosce il negozio da dominio o nome", () => {
    expect(storeFor("https://www.yesstyle.com/it/x.html")?.id).toBe("yesstyle");
    expect(storeFor("https://it.yesstyle.com/x")?.id).toBe("yesstyle");
    expect(storeFor("Lookfantastic")?.id).toBe("lookfantastic");
    expect(storeFor("https://evil-yesstyle.com/")).toBeUndefined();
    expect(storeFor("non un url")).toBeUndefined();
  });
});
