/** Normalizza una query di ricerca: minuscole, senza accenti, spazi compattati. */
export function normalizeQuery(q: string): string {
  return q
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s'-]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** L'autocompletamento parte dalla 3ª lettera. */
export const MIN_QUERY_LENGTH = 3;
