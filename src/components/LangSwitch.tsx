"use client";

import { useI18n } from "@/lib/i18n/client";
import { LANG_COOKIE, localePath, splitLang, type Lang } from "@/lib/i18n/locales";

/** Ricorda la lingua scelta per un anno */
function saveLang(lang: Lang) {
  document.cookie = `${LANG_COOKIE}=${lang}; path=/; max-age=31536000; samesite=lax`;
}

/** IT / EN: salva la scelta (così la home non la cambia più da sola) e apre la stessa pagina nell'altra lingua. */
export function LangSwitch({ className = "" }: { className?: string }) {
  const { lang, t } = useI18n();
  const go = (to: Lang) => {
    saveLang(to);
    const { path } = splitLang(window.location.pathname);
    window.location.assign(localePath(to, path) + window.location.search);
  };
  return (
    <span className={`inline-flex items-center text-xs ${className}`} role="group" aria-label={t("Lingua", "Language")}>
      {(["it", "en"] as const).map((l) => (
        <button
          key={l}
          type="button"
          onClick={() => l !== lang && go(l)}
          aria-pressed={l === lang}
          lang={l}
          aria-label={l === "it" ? "Italiano" : "English"}
          className={`rounded-md px-1.5 py-1 font-medium uppercase ${l === lang ? "text-accent" : "text-muted hover:text-foreground"}`}
        >
          {l}
        </button>
      ))}
    </span>
  );
}
