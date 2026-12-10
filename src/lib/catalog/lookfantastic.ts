/**
 * Lookfantastic: dalla pagina marca (/c/brands/<marca>/?pageNumber=N) i prodotti con link esatto e prezzo,
 * e l'abbinamento ai nostri prodotti. Un link si salva solo se il prodotto è davvero lo stesso:
 * meglio nessun link che un link a un prodotto sbagliato.
 */

export interface LfItem {
  url: string;
  titolo: string;
  prezzo: number | null;
}

export const LF_ORIGIN = "https://www.lookfantastic.it";

const decode = (s: string) =>
  s.replace(/&amp;/g, "&").replace(/&#x27;|&#39;/g, "'").replace(/&quot;/g, '"').trim();

/** Le schede prodotto di una pagina elenco di Lookfantastic. */
export function parseLfList(html: string): LfItem[] {
  const out = new Map<string, LfItem>();
  for (const part of html.split(/<product-card-wrapper/).slice(1)) {
    const path = part.match(/data-quicklook-url="(\/p\/[^"]+)"/)?.[1];
    const titolo = part.match(/data-title="([^"]+)"/)?.[1];
    if (!path || !titolo || out.has(path)) continue;
    const price = part.match(/>\s*(\d{1,3}(?:\.\d{3})*,\d{2})\s*(?:€|&euro;)/)?.[1];
    const n = price ? Number(price.replace(/\./g, "").replace(",", ".")) : NaN;
    out.set(path, { url: LF_ORIGIN + path, titolo: decode(titolo), prezzo: n > 0 ? n : null });
  }
  return [...out.values()];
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

/**
 * Il prodotto di Lookfantastic che corrisponde al nostro, o null. Tutte le parole del nostro nome
 * (numeri compresi: "Snail 92" non è "Snail 96") devono comparire nell'indirizzo o nel titolo,
 * l'indirizzo deve iniziare con la marca e set e cofanetti non valgono.
 */
export function matchLf(brand: string, nome: string, items: LfItem[]): LfItem | null {
  const want = tokens(nome).filter((t) => !tokens(brand).includes(t));
  if (want.length < 2) return null;
  const b = compact(brand);
  let best: { item: LfItem; extra: number } | null = null;
  for (const item of items) {
    const slug = item.url.match(/\/p\/([^/]+)\//)?.[1] ?? "";
    if (!compact(slug).startsWith(b) || BUNDLE.test(slug.replace(/-/g, " ")) || BUNDLE.test(item.titolo)) continue;
    const slugTokens = tokens(slug);
    const have = new Set([...slugTokens, ...tokens(item.titolo)]);
    if (!want.every((t) => have.has(t))) continue;
    // A parità, il prodotto con meno parole in più nell'indirizzo (es. non la versione "mini" o "refill")
    const extra = slugTokens.filter((t) => !want.includes(t) && !tokens(brand).includes(t)).length;
    if (!best || extra < best.extra) best = { item, extra };
  }
  return best && best.extra <= 3 ? best.item : null;
}
