/** Evento analytics (Plausible, se configurato). Nessun dato personale. */
export function track(event: string, props?: Record<string, string | number>) {
  if (typeof window === "undefined") return;
  const w = window as unknown as { plausible?: (e: string, o?: { props?: object }) => void };
  w.plausible?.(event, props ? { props } : undefined);
}
