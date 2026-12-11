"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { useI18n } from "@/lib/i18n/client";
import { track } from "@/lib/analytics";
import { StarIcon } from "@/components/Icon";

interface Suggestion {
  slug: string;
  nome: string;
  brand: string | null;
  immagineUrl: string | null;
  votoMedio: number | null;
}

const MIN = 3;

export function SearchBox({ defaultValue = "", autoFocus = false }: { defaultValue?: string; autoFocus?: boolean }) {
  const router = useRouter();
  const { t, p } = useI18n();
  const listId = useId();
  const [q, setQ] = useState(defaultValue);
  const [items, setItems] = useState<Suggestion[]>([]);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const abortRef = useRef<AbortController | null>(null);
  // I suggerimenti compaiono solo quando l'utente scrive, non per il testo già presente
  const typedRef = useRef(false);

  useEffect(() => {
    const query = q.trim();
    if (!typedRef.current) return;
    if (query.length < MIN) {
      abortRef.current?.abort();
      return;
    }
    const timer = setTimeout(async () => {
      abortRef.current?.abort();
      const ctrl = new AbortController();
      abortRef.current = ctrl;
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(query)}`, { signal: ctrl.signal });
        const data = (await res.json()) as { results: Suggestion[] };
        setItems(data.results);
        setActive(-1);
        setOpen(true);
      } catch {
        /* richiesta annullata */
      }
    }, 150);
    return () => clearTimeout(timer);
  }, [q]);

  const visible = open && q.trim().length >= MIN;

  function go(slug: string) {
    setOpen(false);
    router.push(p(`/prodotto/${slug}`));
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (active >= 0 && items[active]) return go(items[active].slug);
    if (!q.trim()) return;
    track("Ricerca", { q: q.trim() });
    setOpen(false);
    router.push(p(`/cerca?q=${encodeURIComponent(q.trim())}`));
  }

  function onKeyDown(e: React.KeyboardEvent) {
    if (!visible || !items.length) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((a) => (a + 1) % items.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => (a <= 0 ? items.length - 1 : a - 1));
    } else if (e.key === "Escape") {
      setOpen(false);
    }
  }

  return (
    <form onSubmit={submit} role="search" className="relative w-full">
      <input
        type="search"
        name="q"
        value={q}
        autoFocus={autoFocus}
        onChange={(e) => {
          typedRef.current = true;
          setQ(e.target.value);
        }}
        onKeyDown={onKeyDown}
        onFocus={() => typedRef.current && setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
        placeholder={t("Prodotto o brand", "Product or brand")}
        className="input !py-3 pr-24"
        role="combobox"
        aria-expanded={visible}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={active >= 0 ? `${listId}-${active}` : undefined}
        autoComplete="off"
      />
      <button type="submit" className="btn-primary absolute right-1.5 top-1/2 -translate-y-1/2 !py-2">
        {t("Cerca", "Search")}
      </button>
      {visible && (
        <ul
          id={listId}
          role="listbox"
          className="card absolute inset-x-0 top-full z-20 mt-2 max-h-[70vh] overflow-auto p-1 shadow-lg"
        >
          {items.length === 0 && <li className="px-3 py-3 text-sm text-muted">{t("Nessun prodotto trovato", "No products found")}</li>}
          {items.map((s, i) => (
            <li
              key={s.slug}
              id={`${listId}-${i}`}
              role="option"
              aria-selected={i === active}
              onMouseDown={(e) => {
                e.preventDefault();
                go(s.slug);
              }}
              className={`flex cursor-pointer items-center gap-3 rounded-xl px-2 py-2 ${i === active ? "bg-accent-soft" : "hover:bg-background"}`}
            >
              {s.immagineUrl ? (
                <Image
                  src={s.immagineUrl}
                  alt=""
                  width={40}
                  height={40}
                  unoptimized
                  className="h-10 w-10 rounded-lg bg-white object-contain"
                />
              ) : (
                <span className="h-10 w-10 rounded-lg bg-border/60" />
              )}
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-medium">{s.nome}</span>
                {(s.brand || s.votoMedio != null) && (
                  <span className="block truncate text-xs uppercase tracking-wide text-muted">
                    {s.brand?.replace(/-/g, " ")}
                    {s.brand && s.votoMedio != null && " · "}
                    {s.votoMedio != null && (
                      <>
                        <StarIcon className="h-3 w-3 align-[-1px]" /> {s.votoMedio.toFixed(1)}
                      </>
                    )}
                  </span>
                )}
              </span>
            </li>
          ))}
        </ul>
      )}
    </form>
  );
}
