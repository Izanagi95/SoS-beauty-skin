import { buildSearchText, detectFragranceFree, detectSkinTypes } from "./attributes";
import { detectCategory } from "./obf";
import { slugify } from "./slug";

/** Prodotto come esposto da /products.json di un negozio Shopify. */
export interface ShopifyProduct {
  title?: string;
  handle?: string;
  vendor?: string;
  body_html?: string | null;
  product_type?: string;
  tags?: string[] | string;
  variants?: { price?: string }[];
  images?: { src?: string }[];
}

export interface BrandSite {
  /** Nome della marca come lo mostriamo */
  nome: string;
  /** Dominio del negozio ufficiale, es. anua.global */
  dominio: string;
  /** Paese della marca (ISO alpha-2) */
  paese: "KR" | "JP";
  /**
   * Negozio di un rivenditore (non della marca): `dominio` è il rivenditore e si tengono
   * solo i prodotti il cui campo `vendor` corrisponde a questa espressione.
   */
  vendor?: RegExp;
  /** Pagina elenco della marca sul sito del rivenditore, da cui prendere i link alle pagine prodotto */
  listaUrl?: string;
  /**
   * Siti non Shopify (o con /products.json chiuso): sitemap da cui prendere le pagine prodotto,
   * lette poi tramite i dati strutturati JSON-LD (schema.org Product).
   */
  sitemap?: string;
  /** Solo gli URL della sitemap che contengono questo testo (es. "/products/") */
  filtroUrl?: string;
}

export interface MappedSiteProduct {
  nome: string;
  slug: string;
  brand: { nome: string; slug: string };
  categoria: string;
  ingredienti: string | null;
  /** Descrizione del produttore (benefici, modo d'uso), testo semplice */
  descrizione?: string | null;
  immagineUrl: string | null;
  tags: string[];
  senzaProfumo: boolean | null;
  searchText: string;
  /** Pagina del prodotto sul sito della marca */
  fonteUrl: string;
  /** Codice a barre, se il sito lo pubblica (es. nei dati strutturati JSON-LD) */
  ean?: string | null;
}

/** Descrizione senza la lista ingredienti (che ha il suo campo), al massimo 3000 caratteri. */
export function shortDescription(text: string): string | null {
  const cut = text.search(/\b(full )?ingredients?\s*[:\-]/i);
  const d = (cut > 0 ? text.slice(0, cut) : text).trim().slice(0, 3000);
  return d.length >= 40 ? d : null;
}

/** Set, regali, accessori e campioncini: non sono singoli prodotti da recensire. */
const NOT_SINGLE =
  /\b(sets?|duo|trio|bundle|kit|routine|essentials|collection|gift|gwp|keyring|keychain|kerying|pouch|tote|bag|samples?|minis?|travel|stuffer|deluxe|refill|pack of|set of|\d+\s?(ea|pcs)|x\s?\d|value|exclusive bundle|sample|tester|headband|towel|merch|card|shipping|insurance|warranty)\b|\+/i;
const NOT_SINGLE_TYPE =
  /(bundle|set|kit|gift|merch|accessor|tool|sample|device|insurance|shipping)/i;
const PROMO_PART = /\b(top \d*|best|seller|sale|off|shades|free|new|limited|bestseller)\b/i;
/** Voci non vendibili o non reali: servizi, sorprese, omaggi, prodotti ritirati. */
const NOT_PRODUCT =
  /(do not use|service charge|mystery|gipht|gift|holiday edition|\d+-pack|gwalsa|\(gua sha\)|amazon)/i;
/** Almeno una parola da prodotto skincare nel nome o nel tipo (esclude merchandising e accessori). */
const SKINCARE_WORD =
  /(cream|serum|toner|cleans|wash|oil|foam|mask|patch|pad|sun|spf|essence|ampoule|lotion|milk|emulsion|balm|gel|mist|moistur|soap|peel|exfoli|scrub|eye|stick|jelly|booster|shot|treatment|water|spot|mucin|skin ?care)/i;
/** Fuori dall'ambito skincare viso. */
const NOT_SKINCARE =
  /\b(shampoo|conditioner|hair|scalp|body (wash|lotion|mist|scrub|oil|cream)|deodorant|toothpaste|cushion|foundation|concealer|lip ?tint|lipstick|lip gloss|blush|eyeliner|mascara|brow|powder foundation|perfume|supplement|capsule|tablet)\b/i;

export const stripHtml = (html: string) =>
  html
    .replace(/<(br|\/p|\/li|\/div|\/h\d)[^>]*>/gi, "\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&#39;|&rsquo;/g, "'")
    .replace(/[ \t]+/g, " ");

/** Toglie promozioni e decorazioni dal titolo: "[BOGO] Crema (+ Gift) - EU" → "Crema". */
export function cleanTitle(title: string, brand?: string): string {
  // "TOP 4 | Nome | All 10 Shades": tieni il primo pezzo che non è una promozione
  const parts = title.split("|").map((x) => x.trim());
  const main = parts.find((x) => x && !PROMO_PART.test(x)) ?? parts[0];
  let t = main
    .replace(/[\p{Extended_Pictographic}\u{FE0F}\u{200D}]/gu, " ")
    .replace(/\[[^\]]*\]/g, " ")
    .replace(/\*[^*]{1,20}\*/g, " ") // "*renew*", "*NEW*": etichette promozionali
    .replace(/\([^)]*(free|gift|off|%|\+|bogo|limited|exclusive|only)[^)]*\)/gi, " ")
    // Formato e tonalità: la stessa referenza in più misure è un solo prodotto
    .replace(/\s+No\.\s?\d+\b.*$/i, "")
    // "- 6 Colors", "(10 types)", "1pc", "(18 Patches)": varianti e quantità, non parte del nome
    .replace(/\s*[-(]?\s*\b\d+\s*(colou?rs?|types?|shades?|scents?|pcs?|patches|sheets?|packs?)\b\s*\)?/gi, " ")
    .replace(/\(\s*(eu|uk|us|global|korean|eu\s*\/\s*uk)[^)]*version\s*\)/gi, " ")
    .replace(/\(?\s*\d+(\.\d+)?\s*(ml|g|(fl\.?\s?)?oz\.?)\s*\)?/gi, " ")
    .replace(/[_\s-]+(eu|uk|us|global|new)$/i, "")
    .replace(/\s+/g, " ")
    .replace(/^[\s\-|:]+|[\s\-|:(/]+$/g, "")
    .trim();
  // Alcuni negozi ripetono la marca nel nome
  if (brand) t = t.replace(new RegExp(`^${brand.replace(/[^\w]/g, ".?")}\\s+`, "i"), "");
  return t;
}

/** La lista INCI, se la descrizione la contiene dopo un'intestazione "Ingredients". */
export function extractIngredients(html: string | null | undefined): string | null {
  if (!html) return null;
  const text = stripHtml(html);
  const m = text.match(/(?:full\s+)?ingredients?(?:\s+list)?\s*[:：]\s*([^\n]{30,})/i);
  if (!m) return null;
  const list = m[1].trim();
  // Una vera lista INCI è fatta di molte voci separate da virgole
  return list.split(",").length >= 5 ? list.slice(0, 4000) : null;
}

/** Singolo prodotto skincare viso: niente set, omaggi, accessori, trucco o corpo. */
export function isSingleSkincare(title: string, type = ""): boolean {
  if (NOT_SINGLE.test(title) || NOT_SINGLE_TYPE.test(type) || /free\s*gift/i.test(title))
    return false;
  if (NOT_SKINCARE.test(`${title} ${type}`) || NOT_PRODUCT.test(title)) return false;
  return SKINCARE_WORD.test(`${title} ${type}`);
}

/** Categoria dal nome e dal tipo prodotto: essenze e fiale sono sieri, lozioni ed emulsioni creme. */
export function siteCategory(nome: string, type = ""): string {
  const hay = `${nome} ${type}`;
  return detectCategory(nome, [
    type,
    /\bsun\b/i.test(hay) ? "spf" : "",
    /(ampoule|essence)/i.test(hay) ? "serum" : "",
    /\b(lotion|milk|moisture|emulsion)\b/i.test(hay) ? "cream" : "",
  ]);
}

/** Converte un prodotto Shopify nel nostro formato; null se non è un singolo prodotto skincare. */
export function mapShopifyProduct(p: ShopifyProduct, site: BrandSite): MappedSiteProduct | null {
  if (site.vendor && !site.vendor.test((p.vendor ?? "").trim())) return null;
  const raw = p.title ?? "";
  const type = p.product_type ?? "";
  const tags = Array.isArray(p.tags) ? p.tags.join(" ") : (p.tags ?? "");
  if (!raw || !p.handle) return null;
  if (!isSingleSkincare(raw, type)) return null;
  // Omaggi a prezzo zero (alcuni negozi sono solo vetrina e hanno tutto a zero: quelli si tengono)
  const free = p.variants?.length && p.variants.every((v) => Number(v.price ?? 0) === 0);
  if (free && /(gift|free|clone|sample|gwp)/i.test(p.handle)) return null;

  const nome = cleanTitle(raw, site.nome);
  if (nome.length < 3) return null;

  const body = p.body_html ? stripHtml(p.body_html) : "";
  const ingredienti = extractIngredients(p.body_html);
  const image = p.images?.find((i) => i.src)?.src ?? null;

  return {
    nome,
    slug: slugify(`${site.nome} ${nome}`),
    brand: { nome: site.nome, slug: slugify(site.nome) },
    categoria: siteCategory(nome, type),
    ingredienti,
    descrizione: shortDescription(body),
    // Il CDN di Shopify ridimensiona con ?width=
    immagineUrl: image ? `${image}${image.includes("?") ? "&" : "?"}width=600` : null,
    tags: detectSkinTypes(nome, type, tags, body.slice(0, 1500)),
    senzaProfumo: detectFragranceFree(ingredienti),
    searchText: buildSearchText(site.nome, nome),
    fonteUrl: `https://${site.dominio}/products/${p.handle}`,
  };
}
