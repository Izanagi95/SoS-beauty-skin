import { describe, expect, it } from "vitest";
import { productType } from "./product-type";

describe("tipo di prodotto dal nome", () => {
  it.each([
    ["Snail Repair Intensive Ampoule", "Fiala"],
    ["Snail Repair Eye Cream", "Contorno occhi"],
    ["Snail Repair Intensive Gold Eye Gel Patch", "Patch occhi"],
    ["Advanced Snail 96 Mucin Power Essence", "Essenza"],
    ["Snail Truecica Miracle Repair Low pH Gel Cleanser", "Detergente"],
    ["Snail Essential EX Wrinkle Solution Sun Cream", "Protezione solare"],
    ["Snail Repair Intensive BB Cream", "BB cream"],
    ["Advanced Snail Mucin Power Sheet Mask", "Maschera in tessuto"],
    ["All In One Snail Repair Cream", "Crema"],
    ["Crema de manos hidratante", "Crema"],
  ])("%s → %s", (nome, tipo) => expect(productType(nome)).toBe(tipo));

  it("nome senza indizi: nessun tipo", () => expect(productType("Aloe 3+")).toBeNull());
});
