import { headers } from "next/headers";
import { lang as rootLang } from "next/root-params";
import { DEFAULT_LANG, isLang, LANG_HEADER, makeI18n, type I18n, type Lang } from "./locales";

/** Lingua nelle pagine e nei componenti server (segmento [lang]). */
export async function getI18n(): Promise<I18n> {
  const l = await rootLang();
  return makeI18n(isLang(l) ? l : DEFAULT_LANG);
}

/**
 * Lingua nelle server action e nei route handler, dove next/root-params non è disponibile:
 * la legge dall'header impostato dal proxy.
 */
export async function getActionI18n(): Promise<I18n> {
  const l = (await headers()).get(LANG_HEADER);
  return makeI18n(isLang(l) ? (l as Lang) : DEFAULT_LANG);
}
