/**
 * Filtra i link della pagina elenco di un rivenditore (es. YesStyle) prima di aprirli:
 * l'indirizzo contiene già marca, nome e formato ("/en/aestura-ato-barrier-365-cream-80ml/info.html/pid.1"),
 * quindi si possono scartare senza scaricarli le altre marche, i set e i doppioni in altri formati.
 */

const compact = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");

/** Set, bundle e kit: non sono un singolo prodotto da recensire. */
const BUNDLE = /(^|-)(set|bundle|kit|duo|trio|\d+pcs?|\d+-?pack|special-edition-set)(-|$)/;

/** Il nome del prodotto senza formato, mini/jumbo, anno o "renewal": la chiave per riconoscere i doppioni. */
export function productKey(slug: string): string {
  return slug
    .replace(/-\d+(\.\d+)?(ml|g|oz|ea|pcs?|sheets?|patches|p)\b/g, "")
    .replace(/-(mini|jumbo|refill|travel|trial|big|large|special|limited)\b/g, "")
    .replace(/-(20\d\d|renewal|renew|new|upgraded|version|ver)\b/g, "")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

/**
 * Dai link `/en/<slug>/info.html/pid.<n>` tiene solo quelli della marca (lo slug inizia col suo nome),
 * scarta i set e tiene un solo formato per prodotto. Se nessun link inizia col nome della marca
 * (marca scritta diversamente nell'indirizzo) li tiene tutti: ci pensa poi il controllo sulla pagina.
 */
export function filterListLinks(hrefs: string[], brandNames: string[]): { slug: string; pid: string }[] {
  const items = new Map<string, { slug: string; pid: string }>();
  for (const h of hrefs) {
    const m = h.match(/\/([^/]+)\/info\.html\/pid\.(\d+)/);
    if (m && !items.has(m[2])) items.set(m[2], { slug: m[1].toLowerCase(), pid: m[2] });
  }
  const all = [...items.values()];
  const prefixes = brandNames.map(compact).filter(Boolean);
  const ofBrand = all.filter((it) => prefixes.some((p) => compact(it.slug).startsWith(p)));
  const pool = ofBrand.length ? ofBrand : all;
  const seen = new Set<string>();
  return pool.filter((it) => {
    if (BUNDLE.test(it.slug)) return false;
    const key = productKey(it.slug);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}
