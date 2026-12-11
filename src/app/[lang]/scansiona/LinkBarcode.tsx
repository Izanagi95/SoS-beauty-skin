"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { linkBarcode } from "@/lib/catalog/actions";
import { ZoomableImage } from "@/components/ImageZoom";

interface Hit {
  slug: string;
  nome: string;
  brand: string | null;
  immagineUrl: string | null;
}

/**
 * Codice non trovato: l'utente cerca il prodotto per nome e, se c'è già in catalogo
 * (es. importato da un sito brand senza codici), gli collega il codice scansionato.
 */
export function LinkBarcode({ ean }: { ean: string }) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [hits, setHits] = useState<Hit[]>([]);
  const [error, setError] = useState<{ text: string; login?: boolean } | null>(null);
  const [pending, start] = useTransition();
  /** Prodotto toccato: il collegamento vale per tutti, quindi si chiede conferma prima di farlo */
  const [chosen, setChosen] = useState<Hit | null>(null);

  useEffect(() => {
    if (q.trim().length < 3) return;
    const ctrl = new AbortController();
    const t = setTimeout(async () => {
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(q)}`, { signal: ctrl.signal });
        setHits(((await res.json()) as { results: Hit[] }).results ?? []);
      } catch {
        /* richiesta annullata o rete assente: lascia i risultati precedenti */
      }
    }, 250);
    return () => {
      clearTimeout(t);
      ctrl.abort();
    };
  }, [q]);

  const choose = (slug: string) =>
    start(async () => {
      setError(null);
      const r = await linkBarcode(ean, slug);
      if (r.ok) router.push(`/prodotto/${r.slug}`);
      else {
        setError({ text: r.error, login: r.login });
        setChosen(null);
      }
    });

  return (
    <div className="mt-4 border-t border-border pt-4">
      <label htmlFor="link-q" className="font-medium">
        È già nel catalogo con un altro nome?
      </label>
      <p className="text-xs text-muted">
        Cercalo e collega il codice: la prossima scansione lo riconoscerà per tutti.
      </p>
      <input
        id="link-q"
        type="search"
        value={q}
        onChange={(e) => {
          setQ(e.target.value);
          if (e.target.value.trim().length < 3) setHits([]);
        }}
        placeholder="Marca e nome, es. Anua heartleaf toner"
        className="input mt-2 w-full"
        autoComplete="off"
      />
      {chosen && (
        <div role="dialog" aria-label="Conferma collegamento" className="card mt-3 space-y-3 border-accent/40 p-4">
          <p className="text-sm">
            Collegare il codice <strong className="font-mono">{ean}</strong> a{" "}
            <strong>
              {chosen.brand ? `${chosen.brand.replace(/-/g, " ")} · ` : ""}
              {chosen.nome}
            </strong>
            ? Controlla che sia proprio la stessa confezione: la prossima scansione porterà tutti qui.
          </p>
          <div className="flex gap-2">
            <button type="button" disabled={pending} onClick={() => choose(chosen.slug)} className="btn-primary">
              {pending ? "Collego…" : "Sì, è questo"}
            </button>
            <button type="button" disabled={pending} onClick={() => setChosen(null)} className="btn-secondary">
              No, torna alla lista
            </button>
          </div>
        </div>
      )}
      {!chosen && q.trim().length >= 3 && hits.length > 0 && (
        <ul className="mt-2 space-y-1">
          {hits.map((h) => (
            <li key={h.slug}>
              <button
                type="button"
                disabled={pending}
                onClick={() => setChosen(h)}
                className="flex w-full items-center gap-3 rounded-xl px-2 py-2 text-left hover:bg-background disabled:opacity-60"
              >
                {h.immagineUrl ? (
                  <ZoomableImage src={h.immagineUrl} alt={h.nome} className="shrink-0">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={h.immagineUrl}
                      alt=""
                      className="h-12 w-12 rounded-lg bg-white object-contain"
                    />
                  </ZoomableImage>
                ) : (
                  <span className="h-10 w-10 rounded-lg bg-accent-soft" />
                )}
                <span className="min-w-0 flex-1">
                  {h.brand && (
                    <span className="block truncate text-xs uppercase tracking-wide text-muted">
                      {h.brand.replace(/-/g, " ")}
                    </span>
                  )}
                  <span className="block truncate font-medium">{h.nome}</span>
                </span>
                <span className="text-xs font-medium text-accent">È questo</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {error && (
        <p role="alert" className="mt-2 text-sm text-red-600 dark:text-red-400">
          {error.text}{" "}
          {error.login && (
            <Link className="underline" href={`/accedi?next=/scansiona`}>
              Accedi
            </Link>
          )}
        </p>
      )}
    </div>
  );
}
