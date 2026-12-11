import { describe, expect, it } from "vitest";
import { localePath, makeT, splitLang } from "./locales";

describe("lingue", () => {
  it("percorsi", () => {
    expect(localePath("it", "/cerca")).toBe("/cerca");
    expect(localePath("en", "/cerca?q=a")).toBe("/en/cerca?q=a");
    expect(localePath("en", "/")).toBe("/en");
    expect(localePath("en", "https://x.com")).toBe("https://x.com");
    expect(splitLang("/en/prodotto/x")).toEqual({ lang: "en", path: "/prodotto/x" });
    expect(splitLang("/en")).toEqual({ lang: "en", path: "/" });
    expect(splitLang("/english")).toEqual({ lang: "it", path: "/english" });
    expect(splitLang("/cerca")).toEqual({ lang: "it", path: "/cerca" });
  });
  it("testi", () => {
    expect(makeT("en")("Cerca", "Search")).toBe("Search");
    expect(makeT("it")("Cerca", "Search")).toBe("Cerca");
  });
});
