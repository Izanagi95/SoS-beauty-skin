import { describe, expect, it } from "vitest";
import { buildSearchText } from "./attributes";
import { nativeBrandName } from "./native-names";
import { isTooShort, normalizeQuery } from "@/lib/search/normalize";

describe("nomi originali delle marche", () => {
  it("trova il nome coreano o giapponese con qualsiasi grafia della marca", () => {
    expect(nativeBrandName("AESTURA")).toBe("에스트라");
    expect(nativeBrandName("Biore")).toBe("ビオレ");
    expect(nativeBrandName("CeraVe")).toBeNull();
  });
  it("finisce nel testo di ricerca, intatto dopo la normalizzazione", () => {
    const t = buildSearchText("Aestura", "Ato Barrier 365 Cream");
    expect(t).toContain("에스트라");
    expect(t).toContain(normalizeQuery("에스트라"));
    expect(normalizeQuery("キュレル ビオレ")).toBe("キュレル ビオレ"); // il dakuten resta attaccato
  });
  it("due caratteri bastano in coreano, non in latino", () => {
    expect(isTooShort("미샤")).toBe(false);
    expect(isTooShort("ab")).toBe(true);
  });
});
