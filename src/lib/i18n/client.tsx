"use client";

import { createContext, useContext, useMemo } from "react";
import { DEFAULT_LANG, makeI18n, type I18n, type Lang } from "./locales";

const LangContext = createContext<Lang>(DEFAULT_LANG);

export function LangProvider({ lang, children }: { lang: Lang; children: React.ReactNode }) {
  return <LangContext.Provider value={lang}>{children}</LangContext.Provider>;
}

/** Lingua nei componenti client: const { t, p } = useI18n() */
export function useI18n(): I18n {
  const lang = useContext(LangContext);
  return useMemo(() => makeI18n(lang), [lang]);
}
