"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { track } from "@/lib/analytics";
import { cleanEan, isValidEan } from "@/lib/catalog/ean";
import { readLabel, toJpeg, type Candidate } from "./label-reader";
import { findBarcode, loadPhoto, photoToJpeg } from "./photo";
import { Icon } from "@/components/Icon";
import { LinkBarcode } from "./LinkBarcode";

type State =
  | { kind: "idle" }
  | { kind: "scanning" }
  | { kind: "cercando"; ean: string }
  | { kind: "non_trovato"; ean: string }
  | { kind: "in_attesa"; ean: string }
  | { kind: "errore"; message: string };

type LabelStatus = "spento" | "leggo" | "nessuno" | "trovati" | "errore";

/** Foto scelta dall'utente (fotocamera o galleria) e fase dell'analisi. */
interface Photo {
  url: string;
  fase: "codice" | "etichetta" | "fatto";
  /** "2 di 3" quando ne ha scelte più di una */
  indice?: string;
}

/** Quante foto analizzare al massimo per volta (es. fronte, retro, lato). */
const MAX_PHOTOS = 3;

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
  const [photo, setPhoto] = useState<Photo | null>(null);
  const [dragging, setDragging] = useState(false);

  const clearPhoto = useCallback(() => {
    setPhoto((p) => {
      if (p) URL.revokeObjectURL(p.url);
      return null;
    });
  }, []);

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
    clearPhoto();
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
        const detector = new window.BarcodeDetector({
          formats: ["ean_13", "ean_8", "upc_a", "upc_e"],
        });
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
  }, [clearPhoto, lookup, startLabelLoop]);

  /**
   * Foto dalla fotocamera o dalla galleria (anche più di una): prima cerca il codice a barre,
   * poi legge l'etichetta. I candidati di più foto si sommano.
   */
  const onPhotos = useCallback(
    async (files: File[]) => {
      const images = files.filter(
        (f) => f.type.startsWith("image/") || /\.(heic|heif)$/i.test(f.name),
      );
      if (!images.length) return;
      stopRef.current();
      setState({ kind: "idle" });
      setCandidates([]);
      setLabelError("");
      setLabelStatus("spento");
      const list = images.slice(0, MAX_PHOTOS);
      const found = new Map<string, Candidate>();
      for (const [i, file] of list.entries()) {
        const url = URL.createObjectURL(file);
        const indice = list.length > 1 ? `${i + 1} di ${list.length}` : undefined;
        setPhoto((p) => {
          if (p) URL.revokeObjectURL(p.url);
          return { url, fase: "codice", indice };
        });
        let bitmap: ImageBitmap;
        try {
          bitmap = await loadPhoto(file);
        } catch {
          setLabelError("Non riesco ad aprire questa immagine. Prova con una foto JPEG o PNG.");
          setLabelStatus("errore");
          continue;
        }
        try {
          const code = await findBarcode(bitmap);
          if (code) {
            setPhoto((p) => (p ? { ...p, fase: "fatto" } : p));
            track("Codice da foto");
            await lookup(code);
            return;
          }
          setPhoto((p) => (p ? { ...p, fase: "etichetta" } : p));
          setLabelStatus("leggo");
          const jpeg = await photoToJpeg(bitmap);
          const r = jpeg ? await readLabel(jpeg, aiVision) : { candidati: [] };
          for (const c of r.candidati) {
            const prev = found.get(c.slug);
            if (!prev || prev.score < c.score) found.set(c.slug, c);
          }
          if (found.size) {
            setCandidates([...found.values()].sort((a, b) => b.score - a.score).slice(0, 6));
            setLabelStatus("trovati");
            track("Riconoscimento etichetta");
          }
        } catch (e) {
          setLabelError(e instanceof Error ? e.message : "Errore");
          setLabelStatus("errore");
        } finally {
          bitmap.close();
        }
      }
      setPhoto((p) => (p ? { ...p, fase: "fatto" } : p));
      setLabelStatus((s) => (s === "trovati" || s === "errore" ? s : "nessuno"));
    },
    [aiVision, lookup],
  );

  // Desktop: incolla un'immagine dagli appunti (Ctrl+V)
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const files = [...(e.clipboardData?.files ?? [])];
      if (files.some((f) => f.type.startsWith("image/"))) {
        e.preventDefault();
        onPhotos(files);
      }
    };
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
  }, [onPhotos]);

  useEffect(() => () => stopRef.current(), []);

  return (
    <div className="mt-5 space-y-4">
      <div
        className={`relative aspect-square overflow-hidden rounded-3xl bg-stone-950 sm:aspect-[4/3] dark:bg-black dark:ring-1 dark:ring-border ${dragging ? "ring-4 ring-accent" : ""}`}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          onPhotos([...e.dataTransfer.files]);
        }}
      >
        <video ref={videoRef} className="h-full w-full object-cover" muted playsInline />
        {state.kind === "scanning" && (
          <>
            {/* Mirino: quattro angoli */}
            <div
              aria-hidden
              className="pointer-events-none absolute inset-x-10 top-1/2 h-40 -translate-y-1/2"
            >
              {[
                "left-0 top-0 border-l-2 border-t-2 rounded-tl-2xl",
                "right-0 top-0 border-r-2 border-t-2 rounded-tr-2xl",
                "left-0 bottom-0 border-l-2 border-b-2 rounded-bl-2xl",
                "right-0 bottom-0 border-r-2 border-b-2 rounded-br-2xl",
              ].map((c) => (
                <span key={c} className={`absolute h-8 w-8 border-white ${c}`} />
              ))}
            </div>
            <div className="absolute inset-x-0 bottom-0 flex justify-center p-4">
              <p className="inline-flex items-center gap-2 rounded-full bg-black/60 px-4 py-2 text-xs text-white backdrop-blur">
                {labelStatus === "leggo" && (
                  <span className="h-2 w-2 animate-pulse rounded-full bg-accent" />
                )}
                {labelStatus === "leggo"
                  ? "Leggo l'etichetta…"
                  : "Inquadra il codice a barre o il nome"}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                stopRef.current();
                setState({ kind: "idle" });
              }}
              className="absolute right-3 top-3 rounded-full bg-black/50 px-3 py-1.5 text-xs text-white backdrop-blur"
            >
              Chiudi
            </button>
          </>
        )}
        {photo && state.kind !== "scanning" && (
          <div className="absolute inset-0 bg-stone-950">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={photo.url} alt="Foto scelta" className="h-full w-full object-contain" />
            <div className="absolute inset-x-0 bottom-0 flex justify-center p-4">
              <p
                aria-live="polite"
                className="inline-flex items-center gap-2 rounded-full bg-black/60 px-4 py-2 text-xs text-white backdrop-blur"
              >
                {(photo.fase !== "fatto" || state.kind === "cercando") && (
                  <span className="h-2 w-2 animate-pulse rounded-full bg-accent" />
                )}
                {state.kind === "cercando"
                  ? `Codice ${state.ean}: cerco il prodotto…`
                  : photo.fase === "codice"
                    ? "Cerco il codice a barre…"
                    : photo.fase === "etichetta"
                      ? "Nessun codice: leggo l'etichetta…"
                      : labelStatus === "trovati"
                        ? "Ecco cosa ho trovato"
                        : "Analisi finita"}
                {photo.indice && photo.fase !== "fatto" && (
                  <span className="text-white/60">· foto {photo.indice}</span>
                )}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                clearPhoto();
                setCandidates([]);
                setLabelStatus("spento");
                setState({ kind: "idle" });
              }}
              className="absolute right-3 top-3 rounded-full bg-black/50 px-3 py-1.5 text-xs text-white backdrop-blur"
            >
              Chiudi
            </button>
          </div>
        )}
        {!photo && state.kind !== "scanning" && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 p-6 text-center">
            {state.kind === "cercando" ? (
              <p className="flex items-center gap-2 text-white">
                <span className="h-2 w-2 animate-pulse rounded-full bg-accent" /> Cerco {state.ean}…
              </p>
            ) : (
              <>
                <span className="flex h-16 w-16 items-center justify-center rounded-full bg-white/10 text-white">
                  <Icon name="scan" className="h-7 w-7" />
                </span>
                <p className="max-w-60 text-sm text-white/70">
                  {dragging
                    ? "Rilascia qui la foto"
                    : "Codice a barre o nome sulla confezione, anche se è aperta"}
                </p>
                <button onClick={start} className="btn-primary !px-6 !py-3">
                  <Icon name="camera" /> Avvia fotocamera
                </button>
              </>
            )}
          </div>
        )}
      </div>

      {candidates.length > 0 && (
        <section aria-live="polite" className="card p-3">
          <h2 className="px-2 pt-1 text-lg font-medium">È uno di questi?</h2>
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
                    <img
                      src={c.immagineUrl}
                      alt=""
                      className="h-12 w-12 rounded-lg bg-white object-contain"
                    />
                  ) : (
                    <span className="h-12 w-12 rounded-lg bg-accent-soft" />
                  )}
                  <span className="min-w-0 flex-1 text-sm">
                    {c.brand && (
                      <span className="block truncate text-xs uppercase tracking-wide text-muted">
                        {c.brand.replace(/-/g, " ")}
                      </span>
                    )}
                    <span className="block truncate font-medium">{c.nome}</span>
                  </span>
                  <Icon name="arrowRight" className="h-4 w-4 text-muted" />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
      {labelStatus === "nessuno" && candidates.length === 0 && state.kind !== "scanning" && (
        <p className="card p-4 text-sm">
          Non ho riconosciuto il prodotto dalla foto. Prova con il nome scritto più vicino e ben
          illuminato, oppure{" "}
          <Link href="/cerca" className="text-accent underline">
            cercalo per nome
          </Link>
          .
        </p>
      )}
      {labelStatus === "errore" && (
        <p className="text-sm text-muted">Lettura etichetta: {labelError}</p>
      )}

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
          <LinkBarcode ean={state.ean} />
        </div>
      )}
      {state.kind === "in_attesa" && (
        <p className="card p-4 text-sm">
          Questo prodotto è stato appena aggiunto ed è in attesa di verifica. Torna tra poco!
        </p>
      )}

      <div className="flex items-center gap-3 pt-2 text-xs text-muted">
        <span className="h-px flex-1 bg-border" /> oppure <span className="h-px flex-1 bg-border" />
      </div>

      <div className="grid grid-cols-2 gap-2">
        <label className="btn-secondary cursor-pointer !py-3">
          <Icon name="camera" /> Scatta foto
          <input
            type="file"
            accept="image/*"
            capture="environment"
            className="sr-only"
            onChange={(e) => {
              onPhotos([...(e.target.files ?? [])]);
              e.target.value = "";
            }}
          />
        </label>
        <label className="btn-secondary cursor-pointer !py-3">
          <Icon name="image" /> Dalla galleria
          <input
            type="file"
            accept="image/*,.heic,.heif"
            multiple
            className="sr-only"
            onChange={(e) => {
              onPhotos([...(e.target.files ?? [])]);
              e.target.value = "";
            }}
          />
        </label>
      </div>
      <p className="-mt-2 text-center text-xs text-muted">
        Foto del codice a barre o della confezione, fino a {MAX_PHOTOS} insieme (es. fronte e
        retro).
        <span className="hidden sm:inline"> Puoi anche trascinarle qui o incollarle.</span>
      </p>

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
