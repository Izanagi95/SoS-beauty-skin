"use client";

import { startTransition, useEffect, type FormEvent } from "react";

/**
 * Invia il form all'azione del server senza che React lo svuoti: se il server rifiuta
 * (campo mancante, file troppo grande) testi e foto scelte restano dove sono.
 * Da usare insieme a `action={action}` sul form: se si tocca Invia prima che la pagina abbia
 * caricato il JavaScript, l'invio passa comunque dall'azione del server.
 */
export function submitKeepingValues(action: (fd: FormData) => void) {
  return (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    startTransition(() => action(fd));
  };
}

/** Chiede conferma prima di chiudere o ricaricare la pagina con dati non ancora inviati. */
export function useWarnBeforeLeaving(dirty: boolean) {
  useEffect(() => {
    if (!dirty) return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [dirty]);
}

const DRAFT_TTL_MS = 14 * 24 * 60 * 60_000;

/** Bozza salvata sul dispositivo (mai sul server); null se non c'è o è scaduta. */
export function readDraft<T>(key: string): T | null {
  try {
    const raw = JSON.parse(localStorage.getItem(key) ?? "null") as { at: number; data: T } | null;
    if (!raw || Date.now() - raw.at > DRAFT_TTL_MS) return null;
    return raw.data;
  } catch {
    return null;
  }
}

export function writeDraft<T>(key: string, data: T | null) {
  try {
    if (data === null) localStorage.removeItem(key);
    else localStorage.setItem(key, JSON.stringify({ at: Date.now(), data }));
  } catch {
    // spazio pieno o navigazione privata: la bozza non si salva, il form funziona lo stesso
  }
}
