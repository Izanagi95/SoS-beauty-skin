"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { track } from "@/lib/analytics";
import { cleanEan, isValidEan } from "@/lib/catalog/ean";
import { readLabel, toJpeg, type Candidate } from "./label-reader";
import { Icon } from "@/components/Icon";

type State =
  | { kind: "idle" }
  | { kind: "scanning" }
  | { kind: "cercando"; ean: string }
  | { kind: "non_trovato"; ean: string }
  | { kind: "in_attesa"; ean: string }
  | { kind: "errore"; message: string };

type LabelStatus = "spento" | "leggo" | "nessuno" | "trovati" | "errore";

interface BarcodeDetectorLike {
  detect(source: CanvasImageSource): Promise<{ rawValue: string }[]>;
}
declare global {
  interface Window {
    BarcodeDetector?: new (opts: { formats: string[] }) => BarcodeDetectorLike;
  }
}

/** Ogni quanto leggere l'etichetta durante l'inquadratura, e per quante volte al massimo. */
const LABEL_INTERVAL_MS = { ai: 2500, ocr: 1200 };
const LABEL_MAX_ATTEMPTS = { ai: 12, ocr: 40 };

export function Scanner({ aiVision }: { aiVision: boolean }) {
  const router = useRouter();
  const videoRef = useRef<HTMLVideoElement>(null);
  const stopRef = useRef<() => void>(() => {});
  const [state, setState] = useState<State>({ kind: "idle" });
  const [manual, setManual] = useState("");
  const [labelStatus, setLabelStatus] = useState<LabelStatus>("spento");
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [labelError, setLabelError] = useState("");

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

  /** Legge un'immagine (fotogramma o foto) e aggiorna i candidati. */
  const recognize = useCallback(
    async (image: Blob) => {
      setLabelStatus("leggo");
      try {
        const r = await readLabel(image, aiVision);
        if (r.candidati.length) {
          setCandidates(r.candidati);
          setLabelStatus("trovati");
          track("Riconoscimento etichetta");
        } else {
          setLabelStatus((s) => (s === "trovati" ? s : "nessuno"));
        }
        return r.candidati;
      } catch (e) {
        setLabelError(e instanceof Error ? e.message : "Errore");
        setLabelStatus("errore");
        return [];
      }
    },
    [aiVision],
  );

  /** Mentre la fotocamera è aperta, legge l'etichetta a intervalli finché trova un prodotto. */
  const startLabelLoop = useCallback(
    (isActive: () => boolean) => {
      const mode = aiVision ? "ai" : "ocr";
      let attempts = 0;
      const tick = async () => {
        if (!isActive() || attempts >= LABEL_MAX_ATTEMPTS[mode]) return;
        attempts++;
        const frame = videoRef.current && (await toJpeg(videoRef.current));
        const found = frame ? await recognize(frame) : [];
        // Con un candidato molto sicuro smette di leggere (risparmia batteria e chiamate)
        if (found[0]?.score >= 0.8) return;
        setTimeout(tick, LABEL_INTERVAL_MS[mode]);
      };
      setTimeout(tick, 800);
    },
    [aiVision, recognize],
  );

  const start = useCallback(async () => {
    setState({ kind: "scanning" });
    setCandidates([]);
    setLabelError("");
    const video = videoRef.current!;
    let active = true;
    const isActive = () => active;
    try {
      if (window.BarcodeDetector) {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: "environment", width: { ideal: 1920 }, height: { ideal: 1080 } },
          audio: false,
        });
        video.srcObject = stream;
        await video.play();
        const detector = new window.BarcodeDetector({ formats: ["ean_13", "ean_8", "upc_a", "upc_e"] });
        stopRef.current = () => {
          active = false;
          stream.getTracks().forEach((t) => t.stop());
          setLabelStatus("spento");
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
        stopRef.current = () => {
          active = false;
          controls.stop();
          setLabelStatus("spento");
        };
      }
      startLabelLoop(isActive);
    } catch (e) {
      const denied = e instanceof DOMException && e.name === "NotAllowedError";
      setState({
        kind: "errore",
        message: denied
          ? "Permesso fotocamera negato. Abilitalo nelle impostazioni del browser, scatta una foto o inserisci il codice a mano."
          : "Fotocamera non disponibile. Scatta una foto dell'etichetta o inserisci il codice a mano.",
      });
    }
  }, [lookup, startLabelLoop]);

  const onPhoto = useCallback(
    async (file: File | undefined) => {
      if (!file) return;
      stopRef.current();
      setCandidates([]);
      setLabelError("");
      try {
        const bitmap = await createImageBitmap(file);
        const jpeg = await toJpeg(bitmap, 1280);
        bitmap.close();
        const found = jpeg ? await recognize(jpeg) : [];
        if (!found.length) setLabelStatus("nessuno");
      } catch {
        setLabelError("Non riesco ad aprire questa immagine.");
        setLabelStatus("errore");
      }
    },
    [recognize],
  );

  useEffect(() => () => stopRef.current(), []);

  return (
    <div className="mt-5 space-y-4">
      <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-black">
        <video ref={videoRef} className="h-full w-full object-cover" muted playsInline />
        {state.kind === "scanning" && (
          <>
            <div className="pointer-events-none absolute inset-x-8 top-1/2 h-24 -translate-y-1/2 rounded-xl border-2 border-white/80" />
            <p className="absolute inset-x-0 bottom-0 bg-black/50 px-3 py-2 text-center text-xs text-white">
              Inquadra il codice a barre oppure il nome sulla confezione
              {labelStatus === "leggo" && " · leggo l'etichetta…"}
            </p>
          </>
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

      {candidates.length > 0 && (
        <section aria-live="polite" className="card p-3">
          <h2 className="px-1 text-sm font-medium">È uno di questi?</h2>
          <ul className="mt-2 space-y-1">
            {candidates.map((c) => (
              <li key={c.slug}>
                <Link
                  href={`/prodotto/${c.slug}`}
                  onClick={() => stopRef.current()}
                  className="flex items-center gap-3 rounded-xl px-2 py-2 hover:bg-background"
                >
                  {c.immagineUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={c.immagineUrl} alt="" className="h-10 w-10 rounded-lg object-cover" />
                  ) : (
                    <span className="h-10 w-10 rounded-lg bg-background" />
                  )}
                  <span className="min-w-0 text-sm">
                    {c.brand && <span className="block text-xs uppercase text-muted">{c.brand}</span>}
                    <span className="block truncate">{c.nome}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
      {labelStatus === "nessuno" && candidates.length === 0 && state.kind !== "scanning" && (
        <p className="card p-4 text-sm">
          Non ho riconosciuto il prodotto dalla foto. Prova con il nome scritto più vicino e ben illuminato, oppure{" "}
          <Link href="/cerca" className="text-accent underline">
            cercalo per nome
          </Link>
          .
        </p>
      )}
      {labelStatus === "errore" && <p className="text-sm text-muted">Lettura etichetta: {labelError}</p>}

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

      <label className="btn-secondary w-full cursor-pointer">
        <Icon name="camera" /> Fotografa l&apos;etichetta
        <input
          type="file"
          accept="image/*"
          capture="environment"
          className="sr-only"
          onChange={(e) => {
            onPhoto(e.target.files?.[0]);
            e.target.value = "";
          }}
        />
      </label>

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
