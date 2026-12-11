/**
 * Lingue del sito. L'italiano è senza prefisso (/cerca), l'inglese sotto /en (/en/cerca).
 * Internamente tutte le pagine stanno in app/[lang]: il proxy riscrive /cerca in /it/cerca.
 */
export const LANGS = ["it", "en"] as const;
export type Lang = (typeof LANGS)[number];
export const DEFAULT_LANG: Lang = "it";
/** Cookie con la lingua scelta dall'utente (dal selettore) */
export const LANG_COOKIE = "lang";
/** Header impostato dal proxy: lingua della richiesta, per server action e route handler */
export const LANG_HEADER = "x-lang";

export const isLang = (v: unknown): v is Lang => typeof v === "string" && (LANGS as readonly string[]).includes(v);

/** Percorso nella lingua data: localePath("en", "/cerca") = "/en/cerca" */
export function localePath(lang: Lang, path: string): string {
  if (lang === DEFAULT_LANG || !path.startsWith("/")) return path;
  return path === "/" ? "/en" : `/en${path}`;
}

/** Toglie il prefisso di lingua: "/en/cerca" -> { lang: "en", path: "/cerca" } */
export function splitLang(pathname: string): { lang: Lang; path: string } {
  const m = pathname.match(/^\/(en)(\/.*)?$/);
  return m ? { lang: "en", path: m[2] || "/" } : { lang: DEFAULT_LANG, path: pathname };
}

/** Testo nella lingua: t("Cerca", "Search") */
export type T = (it: string, en: string) => string;
export const makeT = (lang: Lang): T => (it, en) => (lang === "en" ? en : it);

export interface I18n {
  lang: Lang;
  t: T;
  /** Percorso interno nella lingua corrente */
  p: (path: string) => string;
  /** Locale per date e numeri */
  locale: "it-IT" | "en-GB";
}
export const makeI18n = (lang: Lang): I18n => ({
  lang,
  t: makeT(lang),
  p: (path) => localePath(lang, path),
  locale: lang === "en" ? "en-GB" : "it-IT",
});
