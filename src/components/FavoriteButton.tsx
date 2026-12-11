"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { useI18n } from "@/lib/i18n/client";
import { toggleFavorite } from "@/lib/favorites/actions";
import { Icon } from "./Icon";

/** Cuore per salvare il prodotto: lo stato si legge dopo il caricamento, così la scheda resta in cache. */
export function FavoriteButton({ productId }: { productId: string }) {
  const [state, setState] = useState<{ logged: boolean; saved: boolean } | null>(null);
  const [pending, start] = useTransition();
  const router = useRouter();
  const pathname = usePathname();
  const { t, p } = useI18n();

  useEffect(() => {
    const ctrl = new AbortController();
    fetch(`/api/preferiti?prodotto=${productId}`, { signal: ctrl.signal })
      .then((r) => r.json())
      .then(setState)
      .catch(() => undefined);
    return () => ctrl.abort();
  }, [productId]);

  const saved = !!state?.saved;
  function onClick() {
    if (state && !state.logged) {
      router.push(p(`/accedi?next=${encodeURIComponent(pathname)}`));
      return;
    }
    setState((s) => (s ? { ...s, saved: !s.saved } : s)); // subito, senza aspettare il server
    start(async () => {
      const res = await toggleFavorite(productId);
      if (res === null) router.push(p(`/accedi?next=${encodeURIComponent(pathname)}`));
      else setState({ logged: true, saved: res });
    });
  }

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={pending || !state}
      aria-pressed={saved}
      className={`btn-secondary gap-1.5 ${saved ? "!border-accent/40 !bg-accent-soft text-accent" : ""}`}
    >
      <Icon name="heart" className={`h-4 w-4 ${saved ? "fill-current" : ""}`} />
      {saved ? t("Salvato", "Saved") : t("Salva", "Save")}
    </button>
  );
}
