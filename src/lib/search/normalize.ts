/** Normalizza una query di ricerca: minuscole, senza accenti, spazi compattati. */
export function normalizeQuery(q: string): string {
  return q
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    // Ricompone coreano e giapponese (sillabe hangul, kana con dakuten) dopo aver tolto gli accenti
    .normalize("NFC")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s'-]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** L'autocompletamento parte dalla 3ª lettera. */
export const MIN_QUERY_LENGTH = 3;

/** Query troppo corta? Coreano, giapponese e cinese bastano 2 caratteri (es. 미샤, 달바). */
export function isTooShort(normalized: string): boolean {
  const cjk = /[\p{Script=Hangul}\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u;
  const min = cjk.test(normalized) ? 2 : MIN_QUERY_LENGTH;
  return normalized.length < min;
}
