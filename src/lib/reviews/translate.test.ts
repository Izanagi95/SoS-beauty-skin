import { describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
vi.mock("@/lib/db/prisma", () => ({ prisma: {} }));
import { buildTranslatePrompt, pickTranslations } from "./translate";

describe("traduzione recensioni", () => {
  it("tiene solo la traduzione verso l'altra lingua", () => {
    const r = pickTranslations({
      lingua: "IT",
      it: { testo: "Idrata bene", pro: "Leggera", contro: "" },
      en: { testo: "Hydrates well", pro: "Light", contro: "" },
    });
    expect(r).toEqual({ lingua: "it", traduzioni: { en: { testo: "Hydrates well", pro: "Light", contro: null } } });
  });
  it("da una terza lingua traduce in entrambe", () => {
    const r = pickTranslations({ lingua: "es", it: { testo: "Ottima" }, en: { testo: "Great" } });
    expect(Object.keys(r.traduzioni).sort()).toEqual(["en", "it"]);
  });
  it("il prompt contiene il testo", () => {
    expect(buildTranslatePrompt({ testo: "ciao", pro: null, contro: null })).toContain('"testo":"ciao"');
  });
});
