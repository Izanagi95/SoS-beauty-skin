import { describe, expect, it } from "vitest";
import { cleanLabelText } from "./label-text";

describe("cleanLabelText", () => {
  it("toglie numeri, parole corte, rumore e duplicati", () => {
    const ocr = "CeraVe\nCREMA IDRATANTE\n50 ml e 1.7 fl oz | Ingredients: AQUA, glycerin... crema";
    expect(cleanLabelText(ocr)).toBe("cerave crema idratante glycerin");
  });
  it("gestisce accenti e testo vuoto", () => {
    expect(cleanLabelText("Lozione Tonificante Rosée")).toBe("lozione tonificante rosee");
    expect(cleanLabelText("  12 / 3 ")).toBe("");
  });
});
