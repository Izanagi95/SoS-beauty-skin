import { describe, expect, it } from "vitest";
import { counterfeitMentions, shouldWarnCounterfeit } from "./counterfeit";

describe("avviso contraffazione", () => {
  it("conta le menzioni", () => {
    expect(
      counterfeitMentions(["Mi sembra falso, la scatola diversa", "Ottima", "Profumo contraffatto?"]),
    ).toBe(2);
  });
  it("non scatta su parole simili", () => {
    expect(counterfeitMentions(["Non è un falsetto ma funziona"])).toBe(0);
  });
  it("una sola menzione non basta", () => {
    expect(shouldWarnCounterfeit(["sembra falso", ...Array(20).fill("ottima crema")])).toBe(false);
  });
  it("due menzioni bastano", () => {
    expect(shouldWarnCounterfeit(["sembra falso", "confezione diversa dal solito", "ok"])).toBe(true);
  });
  it("guarda solo le ultime 30", () => {
    expect(shouldWarnCounterfeit([...Array(30).fill("ok"), "falso", "falso"])).toBe(false);
  });
});
