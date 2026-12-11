/**
 * Abbinamento tra un nostro prodotto e le schede di un negozio. Un link si salva solo se il prodotto
 * è davvero lo stesso: tutte le parole del nostro nome (numeri compresi: "Snail 92" non è "Snail 96")
 * devono comparire nell'indirizzo o nel titolo, e set e cofanetti non valgono.
 */

export interface ShopItem {
  url: string;
  titolo: string;
  prezzo: number | null;
  /** Parte finale dell'indirizzo (handle Shopify, slug Lookfantastic) */
  slug: string;
}

const STOP = new Set(["the", "and", "for", "with", "di", "e", "con", "per", "la", "il", "alla", "al", "da", "in", "of"]);
/** Formati (100ml, 50 g, 2x…) e parole che non distinguono un prodotto. */
const SIZE = /^\d+(\.\d+)?(ml|g|oz|fl|pcs?|ea|x|sheets?|pz)$/;
const BUNDLE = /\b(set|kit|duo|trio|bundle|collection|collezione|routine|box|regalo|gift|confezione)\b/i;

function tokens(s: string): string[] {
  return s
    .normalize("NFD")
    .replace(/\p{Mn}/gu, "")
    .toLowerCase()
    .replace(/(\d)\s+(ml|g|oz)\b/g, "$1$2")
    .split(/[^a-z0-9]+/)
    .filter((t) => t && !STOP.has(t) && !SIZE.test(t));
}

const compact = (s: string) => tokens(s).join("");

export const compactName = compact;

/**
 * La scheda che corrisponde al nostro prodotto, o null. Con brandInSlug l'indirizzo deve iniziare
 * con la marca (negozi che vendono tante marche nella stessa pagina).
 */
export function matchProduct<T extends ShopItem>(
  brand: string,
  nome: string,
  items: T[],
  { brandInSlug = false }: { brandInSlug?: boolean } = {},
): T | null {
  const want = tokens(nome).filter((t) => !tokens(brand).includes(t));
  if (want.length < 2) return null;
  const b = compact(brand);
  let best: { item: T; extra: number } | null = null;
  for (const item of items) {
    const slug = item.slug;
    if ((brandInSlug && !compact(slug).startsWith(b)) || BUNDLE.test(slug.replace(/-/g, " ")) || BUNDLE.test(item.titolo)) continue;
    const slugTokens = tokens(slug);
    const have = new Set([...slugTokens, ...tokens(item.titolo)]);
    if (!want.every((t) => have.has(t))) continue;
    // A parità, il prodotto con meno parole in più nell'indirizzo (es. non la versione "mini" o "refill")
    const extra = slugTokens.filter((t) => !want.includes(t) && !tokens(brand).includes(t)).length;
    if (!best || extra < best.extra) best = { item, extra };
  }
  return best && best.extra <= 3 ? best.item : null;
}
