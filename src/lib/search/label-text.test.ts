import { describe, expect, it } from "vitest";
import { cleanLabelText, findEansInText } from "./label-text";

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

describe("findEansInText", () => {
  it("trova codici a barre validi scritti in cifre, anche a gruppi", () => {
    expect(findEansInText("CeraVe crema\n3 337875 597197\n50 ml")).toEqual(["3337875597197"]);
    expect(findEansInText("EAN 8809598450103 lotto 12345678901")).toEqual(["8809598450103"]);
  });
  it("ignora numeri che non sono codici validi", () => {
    expect(findEansInText("tel 0212345678 lotto 1234567890123 30ml")).toEqual([]);
  });
});
