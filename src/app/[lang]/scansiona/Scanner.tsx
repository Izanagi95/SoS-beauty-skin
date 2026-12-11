"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { track } from "@/lib/analytics";
import { cleanEan, isValidEan } from "@/lib/catalog/ean";
import { readLabel, readLook, toJpeg, type Candidate, type LabelResult } from "./label-reader";
import { findBarcode, loadPhoto, photoToJpeg } from "./photo";
import { Icon } from "@/components/Icon";
import { ZoomableImage } from "@/components/ImageZoom";
import { LinkBarcode } from "./LinkBarcode";
import { useI18n } from "@/lib/i18n/client";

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

const RESULTS_KEY = "scansiona:risultati";
const RESULTS_TTL_MS = 30 * 60_000;
interface SavedResults {
  at: number;
  candidates: Candidate[];
  incerti: boolean;
  letto: string;
}

export function Scanner({ aiVision }: { aiVision: boolean }) {
  const router = useRouter();
  const { t, p: path, lang } = useI18n();
  const videoRef = useRef<HTMLVideoElement>(null);
  const stopRef = useRef<() => void>(() => {});
  const [state, setState] = useState<State>({ kind: "idle" });
  const [manual, setManual] = useState("");
  const [labelStatus, setLabelStatus] = useState<LabelStatus>("spento");
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [labelError, setLabelError] = useState("");
  const [photo, setPhoto] = useState<Photo | null>(null);
  const [dragging, setDragging] = useState(false);
  /** Candidati trovati solo con una corrispondenza debole ("forse") */
  const [incerti, setIncerti] = useState(false);
  const sureRef = useRef(false);
  /** Ultimo testo letto sull'etichetta, per proporre una ricerca se non trova niente */
  const [letto, setLetto] = useState("");
  /** Torcia della fotocamera: null se il telefono non la supporta */
  const [torch, setTorch] = useState<{ on: boolean; toggle: () => void } | null>(null);

  // Risultati dell'ultima scansione salvati nella sessione: se si apre il prodotto sbagliato
  // e si torna indietro, la lista è ancora lì senza rifare la scansione (valgono 30 minuti)
  useEffect(() => {
    try {
      const saved = JSON.parse(sessionStorage.getItem(RESULTS_KEY) ?? "null") as SavedResults | null;
      if (!saved || Date.now() - saved.at > RESULTS_TTL_MS || !saved.candidates.length) return;
      // sessionStorage esiste solo nel browser: il ripristino va fatto dopo l'idratazione
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setCandidates(saved.candidates);
      setIncerti(saved.incerti);
      setLetto(saved.letto);
      setLabelStatus("trovati");
    } catch {
      // sessione non disponibile (navigazione privata): si rifà la scansione
    }
  }, []);
  const firstSave = useRef(true);
  useEffect(() => {
    // Al primo giro i risultati salvati non sono ancora stati ripristinati: non cancellarli
    if (firstSave.current) {
      firstSave.current = false;
      return;
    }
    try {
      if (candidates.length) {
        const saved: SavedResults = { at: Date.now(), candidates, incerti, letto };
        sessionStorage.setItem(RESULTS_KEY, JSON.stringify(saved));
      } else {
        sessionStorage.removeItem(RESULTS_KEY); // lista chiusa o nuova scansione
      }
    } catch {
      // sessione non disponibile
    }
  }, [candidates, incerti, letto]);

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
        setState({ kind: "errore", message: t("Codice non valido. Controlla le cifre.", "Invalid barcode. Check the digits.") });
        return;
      }
      stopRef.current();
      setState({ kind: "cercando", ean });
      track("Scansione");
      try {
        const res = await fetch(`/api/ean/${ean}`);
        const data = (await res.json()) as { status: string; slug?: string };
        if (data.status === "trovato" && data.slug) router.push(path(`/prodotto/${data.slug}`));
        else if (data.status === "in_attesa") setState({ kind: "in_attesa", ean });
        else setState({ kind: "non_trovato", ean });
      } catch {
        setState({ kind: "errore", message: t("Connessione non disponibile. Riprova.", "No connection. Try again.") });
      }
    },
    [router, t, path],
  );

  /**
   * Usa il risultato della lettura di un'etichetta: codice a barre scritto in cifre (il più sicuro),
   * poi i prodotti trovati per nome. true se ha già portato l'utente a una scheda o a un codice.
   */
  const applyLabel = useCallback(
    async (r: LabelResult): Promise<boolean> => {
      if (r.letto) setLetto(r.letto);
      if (r.slug) {
        stopRef.current();
        track("Codice letto in cifre");
        router.push(path(`/prodotto/${r.slug}`));
        return true;
      }
      // Codice letto ma non in catalogo: se ci sono prodotti trovati per nome, mostra prima quelli
      if (r.codice && !r.candidati.length) {
        await lookup(r.codice);
        return true;
      }
      return false;
    },
    [lookup, router, path],
  );

  /** Legge un'immagine (fotogramma o foto) e aggiorna i candidati. */
  const recognize = useCallback(
    async (image: Blob) => {
      setLabelStatus("leggo");
      try {
        const r = await readLabel(image, aiVision, lang);
        if (await applyLabel(r)) return [];
        // Un risultato incerto non sostituisce candidati già sicuri
        if (r.candidati.length && !(r.incerti && sureRef.current)) {
          setCandidates(r.candidati);
          setIncerti(!!r.incerti);
          sureRef.current = !r.incerti;
          setLabelStatus("trovati");
          track("Riconoscimento etichetta");
        } else {
          setLabelStatus((s) => (s === "trovati" ? s : "nessuno"));
        }
        return r.incerti ? [] : r.candidati;
      } catch (e) {
        setLabelError(e instanceof Error ? e.message : t("Errore", "Error"));
        setLabelStatus("errore");
        return [];
      }
    },
    [aiVision, applyLabel, lang, t],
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
    setIncerti(false);
    setLetto("");
    sureRef.current = false;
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
        // Torcia, se il telefono la espone (utile in bagno o con poca luce)
        const [track0] = stream.getVideoTracks();
        const caps = track0?.getCapabilities?.() as { torch?: boolean } | undefined;
        if (caps?.torch) {
          let on = false;
          const toggle = () => {
            on = !on;
            track0
              .applyConstraints({ advanced: [{ torch: on } as MediaTrackConstraintSet] })
              .then(() => setTorch({ on, toggle }))
              .catch(() => setTorch(null));
          };
          setTorch({ on, toggle });
        }
        const detector = new window.BarcodeDetector({
          formats: ["ean_13", "ean_8", "upc_a", "upc_e"],
        });
        stopRef.current = () => {
          active = false;
          stream.getTracks().forEach((t) => t.stop());
          setLabelStatus("spento");
          setTorch(null);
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
        if (controls.switchTorch) {
          let on = false;
          const toggle = () => {
            on = !on;
            controls.switchTorch!(on)
              .then(() => setTorch({ on, toggle }))
              .catch(() => setTorch(null));
          };
          setTorch({ on, toggle });
        }
        stopRef.current = () => {
          active = false;
          controls.stop();
          setLabelStatus("spento");
          setTorch(null);
        };
      }
      startLabelLoop(isActive);
    } catch (e) {
      const denied = e instanceof DOMException && e.name === "NotAllowedError";
      setState({
        kind: "errore",
        message: denied
          ? t(
              "Permesso fotocamera negato. Abilitalo nelle impostazioni del browser, scatta una foto o inserisci il codice a mano.",
              "Camera permission denied. Allow it in your browser settings, take a photo or enter the barcode by hand.",
            )
          : t(
              "Fotocamera non disponibile. Scatta una foto dell'etichetta o inserisci il codice a mano.",
              "Camera not available. Take a photo of the label or enter the barcode by hand.",
            ),
      });
    }
  }, [clearPhoto, lookup, startLabelLoop, t]);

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
      const sure = new Map<string, Candidate>();
      const weak = new Map<string, Candidate>();
      setLetto("");
      setIncerti(false);
      for (const [i, file] of list.entries()) {
        const url = URL.createObjectURL(file);
        const indice = list.length > 1 ? `${i + 1} ${t("di", "of")} ${list.length}` : undefined;
        setPhoto((p) => {
          if (p) URL.revokeObjectURL(p.url);
          return { url, fase: "codice", indice };
        });
        let bitmap: ImageBitmap;
        try {
          bitmap = await loadPhoto(file);
        } catch {
          setLabelError(
            t(
              "Non riesco ad aprire questa immagine. Prova con una foto JPEG o PNG.",
              "I can't open this image. Try a JPEG or PNG photo.",
            ),
          );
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
          const r: LabelResult = jpeg
            ? await readLabel(jpeg, aiVision, lang)
            : { letto: "", candidati: [] };
          if (await applyLabel(r)) {
            setPhoto((p) => (p ? { ...p, fase: "fatto" } : p));
            return;
          }
          // Due elenchi: candidati sicuri e "forse"; quelli sicuri di una foto prevalgono
          const merge = (list: Candidate[], uncertain: boolean | undefined) => {
            const target = uncertain ? weak : sure;
            for (const c of list) {
              const prev = target.get(c.slug);
              if (!prev || prev.score < c.score) target.set(c.slug, c);
            }
          };
          merge(r.candidati, r.incerti);
          // Etichetta non letta o dubbia: si confronta l'aspetto della confezione col catalogo
          if (!r.candidati.length || r.incerti) {
            const small = await photoToJpeg(bitmap, 512);
            if (small) {
              const look = await readLook(small);
              merge(look.candidati, look.incerti);
            }
          }
          const best = sure.size ? sure : weak;
          if (best.size) {
            setCandidates([...best.values()].sort((a, b) => b.score - a.score).slice(0, 6));
            setIncerti(!sure.size);
            setLabelStatus("trovati");
            track("Riconoscimento etichetta");
          }
        } catch (e) {
          setLabelError(e instanceof Error ? e.message : t("Errore", "Error"));
          setLabelStatus("errore");
        } finally {
          bitmap.close();
        }
      }
      setPhoto((p) => (p ? { ...p, fase: "fatto" } : p));
      setLabelStatus((s) => (s === "trovati" || s === "errore" ? s : "nessuno"));
    },
    [aiVision, applyLabel, lookup, lang, t],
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
        className={`relative aspect-[4/3] max-h-[34dvh] w-full overflow-hidden rounded-3xl bg-stone-950 dark:bg-black dark:ring-1 dark:ring-border ${dragging ? "ring-4 ring-accent" : ""}`}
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
                  ? t("Leggo l'etichetta…", "Reading the label…")
                  : t("Inquadra il codice a barre o il nome", "Frame the barcode or the name")}
              </p>
            </div>
            {torch && (
              <button
                type="button"
                onClick={torch.toggle}
                aria-pressed={torch.on}
                className={`absolute left-3 top-3 rounded-full px-3 py-1.5 text-xs backdrop-blur ${torch.on ? "bg-white text-stone-900" : "bg-black/50 text-white"}`}
              >
                {torch.on ? t("Torcia accesa", "Torch on") : t("Torcia", "Torch")}
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                stopRef.current();
                setState({ kind: "idle" });
              }}
              className="absolute right-3 top-3 rounded-full bg-black/50 px-3 py-1.5 text-xs text-white backdrop-blur"
            >
              {t("Chiudi", "Close")}
            </button>
          </>
        )}
        {photo && state.kind !== "scanning" && (
          <div className="absolute inset-0 bg-stone-950">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={photo.url} alt={t("Foto scelta", "Chosen photo")} className="h-full w-full object-contain" />
            <div className="absolute inset-x-0 bottom-0 flex justify-center p-4">
              <p
                aria-live="polite"
                className="inline-flex items-center gap-2 rounded-full bg-black/60 px-4 py-2 text-xs text-white backdrop-blur"
              >
                {(photo.fase !== "fatto" || state.kind === "cercando") && (
                  <span className="h-2 w-2 animate-pulse rounded-full bg-accent" />
                )}
                {state.kind === "cercando"
                  ? t(`Codice ${state.ean}: cerco il prodotto…`, `Barcode ${state.ean}: looking for the product…`)
                  : photo.fase === "codice"
                    ? t("Cerco il codice a barre…", "Looking for the barcode…")
                    : photo.fase === "etichetta"
                      ? t("Nessun codice: leggo l'etichetta…", "No barcode: reading the label…")
                      : labelStatus === "trovati"
                        ? t("Ecco cosa ho trovato", "Here's what I found")
                        : t("Analisi finita", "Done")}
                {photo.indice && photo.fase !== "fatto" && (
                  <span className="text-white/60">· {t("foto", "photo")} {photo.indice}</span>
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
              {t("Chiudi", "Close")}
            </button>
          </div>
        )}
        {!photo && state.kind !== "scanning" && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 p-6 text-center">
            {state.kind === "cercando" ? (
              <p className="flex items-center gap-2 text-white">
                <span className="h-2 w-2 animate-pulse rounded-full bg-accent" /> {t("Cerco", "Looking up")} {state.ean}…
              </p>
            ) : (
              <>
                <span className="flex h-16 w-16 items-center justify-center rounded-full bg-white/10 text-white [@media(max-height:760px)]:hidden">
                  <Icon name="scan" className="h-7 w-7" />
                </span>
                <p className="max-w-60 text-sm text-white/70">
                  {dragging
                    ? t("Rilascia qui la foto", "Drop the photo here")
                    : t(
                        "Codice a barre o nome sulla confezione, anche se è aperta",
                        "Barcode or name on the packaging, even if it's been opened",
                      )}
                </p>
                <button onClick={start} className="btn-primary !px-6 !py-3">
                  <Icon name="camera" /> {t("Avvia fotocamera", "Start camera")}
                </button>
              </>
            )}
          </div>
        )}
      </div>

      {candidates.length > 0 && (
        <section aria-live="polite" className="card p-3">
          <h2 className="px-2 pt-1 text-lg font-medium">
            {incerti ? t("Forse è uno di questi?", "Could it be one of these?") : t("È uno di questi?", "Is it one of these?")}
          </h2>
          {incerti && (
            <p className="px-2 text-xs text-muted">
              {t(
                "Somiglianza bassa: controlla bene, oppure prova un'altra foto più vicina al nome.",
                "Low match: check carefully, or try another photo closer to the name.",
              )}
            </p>
          )}
          <ul className="mt-2 space-y-1">
            {candidates.map((c) => (
              <li key={c.slug}>
                <Link
                  href={path(`/prodotto/${c.slug}`)}
                  onClick={() => stopRef.current()}
                  className="flex items-center gap-3 rounded-xl px-2 py-2 hover:bg-background"
                >
                  {c.immagineUrl ? (
                    <ZoomableImage src={c.immagineUrl} alt={c.nome} className="shrink-0">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={c.immagineUrl}
                        alt=""
                        className="h-14 w-14 rounded-lg bg-white object-contain"
                      />
                    </ZoomableImage>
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
        <div className="card p-4 text-sm">
          <p>
            {t(
              "Non ho riconosciuto il prodotto. Prova una foto più vicina al nome o al codice a barre, con buona luce.",
              "I didn't recognise the product. Try a photo closer to the name or the barcode, in good light.",
            )}
          </p>
          {letto.trim().length >= 3 && (
            <p className="mt-2 text-muted">
              {t("Ho letto:", "I read:")} <span className="italic">«{letto.slice(0, 80)}»</span>
            </p>
          )}
          <Link
            href={
              letto.trim().length >= 3
                ? path(`/cerca?q=${encodeURIComponent(letto.slice(0, 60))}`)
                : path("/cerca")
            }
            className="btn-secondary mt-3"
          >
            <Icon name="search" />{" "}
            {letto.trim().length >= 3 ? t("Cerca questo testo", "Search for this text") : t("Cerca per nome", "Search by name")}
          </Link>
        </div>
      )}
      {labelStatus === "errore" && (
        <p className="text-sm text-muted">{t("Lettura etichetta:", "Label reading:")} {labelError}</p>
      )}

      {state.kind === "errore" && (
        <p role="alert" className="text-sm text-red-600 dark:text-red-400">
          {state.message}
        </p>
      )}
      {state.kind === "non_trovato" && (
        <div className="card p-4 text-sm">
          <p>
            {t("Il prodotto", "The product")} <strong>{state.ean}</strong>{" "}
            {t("non è ancora nel catalogo.", "isn't in the catalogue yet.")}
          </p>
          <Link href={path(`/aggiungi?ean=${state.ean}`)} className="btn-primary mt-3">
            {t("Aggiungilo con 2 foto", "Add it with 2 photos")}
          </Link>
          <LinkBarcode ean={state.ean} />
        </div>
      )}
      {state.kind === "in_attesa" && (
        <p className="card p-4 text-sm">
          {t(
            "Questo prodotto è stato appena aggiunto ed è in attesa di verifica. Torna tra poco!",
            "This product has just been added and is waiting to be checked. Come back soon!",
          )}
        </p>
      )}

      <div className="flex items-center gap-3 pt-2 text-xs text-muted">
        <span className="h-px flex-1 bg-border" /> {t("oppure", "or")} <span className="h-px flex-1 bg-border" />
      </div>

      <div className="grid grid-cols-2 gap-2">
        <label className="btn-secondary cursor-pointer !py-2.5 sm:!py-3">
          <Icon name="camera" /> {t("Scatta foto", "Take photo")}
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
        <label className="btn-secondary cursor-pointer !py-2.5 sm:!py-3">
          <Icon name="image" /> {t("Dalla galleria", "From gallery")}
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
        {t(
          `Foto del codice a barre o della confezione, fino a ${MAX_PHOTOS} insieme (es. fronte e retro).`,
          `Photos of the barcode or the packaging, up to ${MAX_PHOTOS} at once (e.g. front and back).`,
        )}
        <span className="hidden sm:inline">
          {" "}
          {t("Puoi anche trascinarle qui o incollarle.", "You can also drag them here or paste them.")}
        </span>
      </p>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          lookup(manual);
        }}
        className="flex gap-2"
      >
        <label htmlFor="ean" className="sr-only">
          {t("Codice a barre", "Barcode")}
        </label>
        <input
          id="ean"
          inputMode="numeric"
          placeholder={t("Oppure digita il codice (EAN)", "Or type the barcode (EAN)")}
          value={manual}
          onChange={(e) => setManual(e.target.value)}
          className="input"
        />
        <button className="btn-secondary">{t("Cerca", "Search")}</button>
      </form>
    </div>
  );
}
