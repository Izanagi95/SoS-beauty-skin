import { buildSearchText, detectFragranceFree, detectSkinTypes } from "./attributes";
import { isValidEan } from "./ean";
import { slugify } from "./slug";
import {
  cleanTitle,
  extractIngredients,
  isSingleSkincare,
  shortDescription,
  siteCategory,
  stripHtml,
  type BrandSite,
  type MappedSiteProduct,
} from "./shopify";

/** Il nodo schema.org Product di una pagina, come lo pubblicano i siti (campi usati da noi). */
export interface LdProduct {
  "@type"?: string | string[];
  name?: string;
  description?: string;
  image?: string | string[] | { url?: string } | { url?: string }[];
  sku?: string;
  gtin?: string;
  gtin8?: string;
  gtin12?: string;
  gtin13?: string;
  gtin14?: string;
  category?: string;
  brand?: string | { name?: string } | { name?: string }[];
  offers?:
    | { gtin13?: string; gtin?: string; sku?: string }
    | { gtin13?: string; gtin?: string; sku?: string }[];
}

const isProduct = (x: unknown): x is LdProduct =>
  !!x && typeof x === "object" && [(x as LdProduct)["@type"]].flat().some((t) => t === "Product");

/** Trova il Product nei blocchi <script type="application/ld+json"> di una pagina HTML. */
export function findLdProduct(html: string): LdProduct | null {
  for (const m of html.matchAll(/<script[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)) {
    let data: unknown;
    try {
      data = JSON.parse(m[1].trim());
    } catch {
      continue; // blocco malformato: prova il successivo
    }
    const nodes = [
      data,
      ...(Array.isArray(data) ? data : []),
      ...((data as { "@graph"?: unknown[] })?.["@graph"] ?? []),
    ];
    const found = nodes.flat().find(isProduct);
    if (found) return found;
  }
  return null;
}

/** Primo GTIN valido tra i campi del prodotto e delle offerte (lo SKU vale solo se è un codice a barre). */
export function ldBarcode(p: LdProduct): string | null {
  const offers = [p.offers ?? []].flat();
  const candidates = [
    p.gtin13,
    p.gtin,
    p.gtin12,
    p.gtin14,
    p.gtin8,
    ...offers.flatMap((o) => [o.gtin13, o.gtin]),
    p.sku,
    ...offers.map((o) => o.sku),
  ];
  for (const c of candidates) {
    const digits = String(c ?? "").replace(/\D/g, "");
    if (/^\d{8,14}$/.test(digits) && isValidEan(digits)) return digits;
  }
  return null;
}

function ldImage(img: LdProduct["image"]): string | null {
  const first = [img ?? []].flat()[0];
  const url = typeof first === "string" ? first : first?.url;
  if (!url) return null;
  return url.startsWith("//") ? `https:${url}` : url;
}

const compactName = (s: string) =>
  s.normalize("NFD").replace(/\p{Mn}/gu, "").toLowerCase().replace(/[^a-z0-9]/g, "");

/** Stessa marca scritta in modo diverso: "Realbarrier" e "real-barrier", "3W CLINIC" e "3w-clinic". */
export function sameBrand(brand: string, vendor: RegExp): boolean {
  const b = compactName(brand);
  if (!b) return false;
  const alts = vendor.source.replace(/^\^\(?|\)?\$$/g, "").split("|");
  return alts.some((a) => compactName(a.replace(/\\.|[?*+]/g, "")) === b);
}

/** Converte il Product JSON-LD di una pagina prodotto; null se non è un singolo prodotto skincare. */
export function mapLdProduct(p: LdProduct, url: string, site: BrandSite): MappedSiteProduct | null {
  const raw = stripHtml(p.name ?? "").trim();
  const type = p.category ?? "";
  if (!raw || !isSingleSkincare(raw, type)) return null;
  // Pagine di un rivenditore: solo i prodotti della marca cercata
  if (site.vendor) {
    const brand = [p.brand ?? []].flat().map((b) => (typeof b === "string" ? b : (b.name ?? "")))[0] ?? "";
    if (!site.vendor.test(brand.trim()) && !site.vendor.test(slugify(brand)) && !sameBrand(brand, site.vendor))
      return null;
  }
  const nome = cleanTitle(raw, site.nome);
  if (nome.length < 3) return null;
  const descr = p.description ? stripHtml(p.description) : "";
  const ingredienti = extractIngredients(p.description);
  return {
    nome,
    slug: slugify(`${site.nome} ${nome}`),
    brand: { nome: site.nome, slug: slugify(site.nome) },
    categoria: siteCategory(nome, type),
    ingredienti,
    // Sui rivenditori la description del JSON-LD parla di spedizioni: la descrizione arriva dalla pagina
    descrizione: site.vendor ? null : shortDescription(descr),
    immagineUrl: ldImage(p.image),
    tags: detectSkinTypes(nome, type, descr.slice(0, 1500)),
    senzaProfumo: detectFragranceFree(ingredienti),
    searchText: buildSearchText(site.nome, nome),
    fonteUrl: url,
    ean: ldBarcode(p),
  };
}
