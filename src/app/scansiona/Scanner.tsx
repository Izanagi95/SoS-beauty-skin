"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { track } from "@/lib/analytics";
import { cleanEan, isValidEan } from "@/lib/catalog/ean";

type State =
  | { kind: "idle" }
  | { kind: "scanning" }
  | { kind: "cercando"; ean: string }
  | { kind: "non_trovato"; ean: string }
  | { kind: "in_attesa"; ean: string }
  | { kind: "errore"; message: string };

interface BarcodeDetectorLike {
  detect(source: CanvasImageSource): Promise<{ rawValue: string }[]>;
}
declare global {
  interface Window {
    BarcodeDetector?: new (opts: { formats: string[] }) => BarcodeDetectorLike;
  }
}

export function Scanner() {
  const router = useRouter();
  const videoRef = useRef<HTMLVideoElement>(null);
  const stopRef = useRef<() => void>(() => {});
  const [state, setState] = useState<State>({ kind: "idle" });
  const [manual, setManual] = useState("");

  const lookup = useCallback(
    async (raw: string) => {
      const ean = cleanEan(raw);
      if (!isValidEan(ean)) {
        setState({ kind: "errore", message: "Codice non valido. Controlla le cifre." });
        return;
      }
      stopRef.current();
      setState({ kind: "cercando", ean });
      track("Scansione");
      try {
        const res = await fetch(`/api/ean/${ean}`);
        const data = (await res.json()) as { status: string; slug?: string };
        if (data.status === "trovato" && data.slug) router.push(`/prodotto/${data.slug}`);
        else if (data.status === "in_attesa") setState({ kind: "in_attesa", ean });
        else setState({ kind: "non_trovato", ean });
      } catch {
        setState({ kind: "errore", message: "Connessione non disponibile. Riprova." });
      }
    },
    [router],
  );

  const start = useCallback(async () => {
    setState({ kind: "scanning" });
    const video = videoRef.current!;
    try {
      if (window.BarcodeDetector) {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: "environment" },
          audio: false,
        });
        video.srcObject = stream;
        await video.play();
        const detector = new window.BarcodeDetector({ formats: ["ean_13", "ean_8", "upc_a", "upc_e"] });
        let active = true;
        stopRef.current = () => {
          active = false;
          stream.getTracks().forEach((t) => t.stop());
        };
        const loop = async () => {
          if (!active) return;
          try {
            const codes = await detector.detect(video);
            const valid = codes.map((c) => cleanEan(c.rawValue)).find(isValidEan);
            if (valid) return lookup(valid);
          } catch {
            /* frame non pronto */
          }
          setTimeout(loop, 200);
        };
        loop();
      } else {
        // Fallback per Safari/Firefox
        const { BrowserMultiFormatReader } = await import("@zxing/browser");
        const reader = new BrowserMultiFormatReader();
        const controls = await reader.decodeFromVideoDevice(undefined, video, (result) => {
          const code = result ? cleanEan(result.getText()) : "";
          if (isValidEan(code)) lookup(code);
        });
        stopRef.current = () => controls.stop();
      }
    } catch (e) {
      const denied = e instanceof DOMException && e.name === "NotAllowedError";
      setState({
        kind: "errore",
        message: denied
          ? "Permesso fotocamera negato. Abilitalo nelle impostazioni del browser o inserisci il codice a mano."
          : "Fotocamera non disponibile. Inserisci il codice a mano.",
      });
    }
  }, [lookup]);

  useEffect(() => () => stopRef.current(), []);

  return (
    <div className="mt-5 space-y-4">
      <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-black">
        <video ref={videoRef} className="h-full w-full object-cover" muted playsInline />
        {state.kind === "scanning" && (
          <div className="pointer-events-none absolute inset-x-8 top-1/2 h-24 -translate-y-1/2 rounded-xl border-2 border-white/80" />
        )}
        {state.kind !== "scanning" && (
          <div className="absolute inset-0 flex items-center justify-center">
            {state.kind === "cercando" ? (
              <p className="text-white">Cerco {state.ean}…</p>
            ) : (
              <button onClick={start} className="btn-primary">
                Avvia fotocamera
              </button>
            )}
          </div>
        )}
      </div>

      {state.kind === "errore" && (
        <p role="alert" className="text-sm text-red-600 dark:text-red-400">
          {state.message}
        </p>
      )}
      {state.kind === "non_trovato" && (
        <div className="card p-4 text-sm">
          <p>
            Il prodotto <strong>{state.ean}</strong> non è ancora nel catalogo.
          </p>
          <Link href={`/aggiungi?ean=${state.ean}`} className="btn-primary mt-3">
            Aggiungilo con 2 foto
          </Link>
        </div>
      )}
      {state.kind === "in_attesa" && (
        <p className="card p-4 text-sm">
          Questo prodotto è stato appena aggiunto ed è in attesa di verifica. Torna tra poco!
        </p>
      )}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          lookup(manual);
        }}
        className="flex gap-2"
      >
        <label htmlFor="ean" className="sr-only">
          Codice a barre
        </label>
        <input
          id="ean"
          inputMode="numeric"
          placeholder="Oppure digita il codice (EAN)"
          value={manual}
          onChange={(e) => setManual(e.target.value)}
          className="input"
        />
        <button className="btn-secondary">Cerca</button>
      </form>
    </div>
  );
}
