/** Pulisce un codice EAN/UPC digitato o scansionato. */
export function cleanEan(raw: string): string {
  return raw.replace(/\D/g, "");
}

/** Verifica la cifra di controllo GS1 (EAN-8, UPC-A, EAN-13, GTIN-14). */
export function isValidEan(code: string): boolean {
  if (!/^(\d{8}|\d{12}|\d{13}|\d{14})$/.test(code)) return false;
  const digits = code.split("").map(Number);
  const check = digits.pop()!;
  const sum = digits
    .reverse()
    .reduce((s, d, i) => s + d * (i % 2 === 0 ? 3 : 1), 0);
  return (10 - (sum % 10)) % 10 === check;
}
