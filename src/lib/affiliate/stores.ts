/**
 * Negozi ammessi (whitelist). Nessun marketplace aperto.
 * Un link diventa di affiliazione se il negozio ha un ID della rete E la chiave della rete è nel .env:
 * - Awin: awinMerchantId + AWIN_PUBLISHER_ID
 * - CJ:   cjAdvertiserLinkId + CJ_PUBLISHER_ID
 * - altrimenti, per i negozi della whitelist: Skimlinks (SKIMLINKS_ID) o Sovrn Commerce (SOVRN_KEY)
 * Gli ID dei negozi si leggono nella piattaforma dopo l'approvazione (vedi AFFILIAZIONI.md):
 * quelli "da confermare" vanno verificati lì prima del lancio.
 */
export interface Store {
  id: string;
  nome: string;
  /** Domini del negozio: servono a riconoscere i link già salvati (offerte, pagine di origine) */
  hosts: string[];
  /** URL di ricerca: {q} viene sostituito con la query */
  searchUrl: string;
  awinMerchantId?: string;
  /** ID del link (AID) creato in CJ per il negozio */
  cjAdvertiserLinkId?: string;
}

export const STORES: Store[] = [
  // Douglas: Awin, merchant ID da leggere nella piattaforma
  { id: "douglas", nome: "Douglas", hosts: ["douglas.it"], searchUrl: "https://www.douglas.it/it/search?q={q}" },
  { id: "sephora", nome: "Sephora", hosts: ["sephora.it"], searchUrl: "https://www.sephora.it/ricerca?q={q}" },
  // Notino: CJ Affiliate, link ID da creare nella piattaforma
  { id: "notino", nome: "Notino", hosts: ["notino.it"], searchUrl: "https://www.notino.it/search.asp?exps={q}" },
  {
    id: "lookfantastic",
    nome: "Lookfantastic",
    hosts: ["lookfantastic.it"],
    searchUrl: "https://www.lookfantastic.it/search?q={q}",
    awinMerchantId: "9496", // Lookfantastic IT (profilo Awin 9496): da confermare
  },
  {
    id: "yesstyle",
    nome: "YesStyle",
    hosts: ["yesstyle.com"],
    searchUrl: "https://www.yesstyle.com/it/list.html?q={q}",
    awinMerchantId: "25699",
  },
  { id: "farmacia", nome: "Farmacia online (Farmasave)", hosts: ["farmasave.it"], searchUrl: "https://www.farmasave.it/ricerca?q={q}" },
];

export function getStore(id: string): Store | undefined {
  return STORES.find((s) => s.id === id);
}

/** Negozio a cui appartiene un URL (per dominio), o per nome come salvato nelle offerte */
export function storeFor(urlOrName: string): Store | undefined {
  const byName = STORES.find((s) => s.id === urlOrName.toLowerCase() || s.nome.toLowerCase() === urlOrName.toLowerCase());
  if (byName) return byName;
  try {
    const host = new URL(urlOrName).hostname.replace(/^www\./, "");
    return STORES.find((s) => s.hosts.some((h) => host === h || host.endsWith(`.${h}`)));
  } catch {
    return undefined;
  }
}

export function storeSearchUrl(store: Store, query: string): string {
  return store.searchUrl.replace("{q}", encodeURIComponent(query));
}

export interface AffiliateKeys {
  awinPublisherId: string;
  cjPublisherId: string;
  /** Rete "tutto incluso" per i negozi senza accordo diretto: Skimlinks (ID publisher) o Sovrn Commerce (API key) */
  skimlinksId?: string;
  sovrnKey?: string;
}

/** Avvolge un URL nel deep link della rete del negozio, se configurato; altrimenti lo lascia com'è. */
export function affiliateUrl(url: string, store: Store | undefined, keys: AffiliateKeys): string {
  if (store?.awinMerchantId && keys.awinPublisherId) {
    const p = new URLSearchParams({ awinmid: store.awinMerchantId, awinaffid: keys.awinPublisherId, ued: url });
    return `https://www.awin1.com/cread.php?${p}`;
  }
  if (store?.cjAdvertiserLinkId && keys.cjPublisherId) {
    return `https://www.anrdoezrs.net/click-${keys.cjPublisherId}-${store.cjAdvertiserLinkId}?${new URLSearchParams({ url })}`;
  }
  // Nessun accordo diretto: la rete "tutto incluso" (se configurata) pensa a riconoscere il negozio
  if (store && keys.skimlinksId) {
    return `https://go.skimresources.com/?${new URLSearchParams({ id: keys.skimlinksId, xs: "1", url })}`;
  }
  if (store && keys.sovrnKey) {
    return `https://redirect.viglink.com/?${new URLSearchParams({ key: keys.sovrnKey, u: url })}`;
  }
  return url;
}
