/**
 * Lookfantastic: dalla pagina marca (/c/brands/<marca>/?pageNumber=N) i prodotti con link esatto e prezzo,
 * e l'abbinamento ai nostri prodotti. Un link si salva solo se il prodotto è davvero lo stesso:
 * meglio nessun link che un link a un prodotto sbagliato.
 */

import { matchProduct, type ShopItem } from "./product-match";

export type LfItem = ShopItem;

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
    out.set(path, { url: LF_ORIGIN + path, titolo: decode(titolo), prezzo: n > 0 ? n : null, slug: path.split("/")[2] });
  }
  return [...out.values()];
}

/** Su Lookfantastic l'indirizzo inizia sempre con la marca. */
export const matchLf = (brand: string, nome: string, items: LfItem[]) =>
  matchProduct(brand, nome, items, { brandInSlug: true });
