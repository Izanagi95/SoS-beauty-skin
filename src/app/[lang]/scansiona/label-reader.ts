"use client";

import type { Worker } from "tesseract.js";
import type { Lang } from "@/lib/i18n/locales";

export interface Candidate {
  slug: string;
  nome: string;
  brand: string | null;
  immagineUrl: string | null;
  score: number;
}

export interface LabelResult {
  letto: string;
  candidati: Candidate[];
  /** I candidati sono solo somiglianze deboli ("forse è…") */
  incerti?: boolean;
  /** Codice a barre letto in cifre sull'etichetta */
  codice?: string | null;
  /** Prodotto trovato direttamente da quel codice */
  slug?: string;
}

/** Riduce l'immagine (lato lungo max `maxSide`) e la restituisce come JPEG. */
export async function toJpeg(
  source: HTMLVideoElement | ImageBitmap,
  maxSide = 1024,
): Promise<Blob | null> {
  const w = source instanceof HTMLVideoElement ? source.videoWidth : source.width;
  const h = source instanceof HTMLVideoElement ? source.videoHeight : source.height;
  if (!w || !h) return null;
  const k = Math.min(1, maxSide / Math.max(w, h));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(w * k);
  canvas.height = Math.round(h * k);
  canvas.getContext("2d")!.drawImage(source, 0, 0, canvas.width, canvas.height);
  return new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.8));
}

let worker: Promise<Worker> | null = null;

/** OCR nel browser: l'immagine non lascia il dispositivo. Il modello (~10 MB) si scarica una volta. */
async function ocr(image: Blob): Promise<string> {
  worker ??= import("tesseract.js").then((t) => t.createWorker(["ita", "eng"]));
  const { data } = await (await worker).recognize(image);
  return data.text;
}

/**
 * Legge l'etichetta e cerca i prodotti corrispondenti.
 * Con l'IA configurata la foto va al server (più precisa con loghi e scritte stilizzate),
 * altrimenti il testo viene letto sul telefono e al server arriva solo il testo.
 */
export async function readLabel(image: Blob, aiVision: boolean, lang: Lang = "it"): Promise<LabelResult> {
  let res: Response;
  // La lingua dei messaggi d'errore: questa API non passa dal proxy
  const url = `/api/riconosci?lang=${lang}`;
  if (aiVision) {
    const form = new FormData();
    form.append("foto", image, "etichetta.jpg");
    res = await fetch(url, { method: "POST", body: form });
  } else {
    const testo = await ocr(image);
    res = await fetch(url, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ testo }),
    });
  }
  if (!res.ok)
    throw new Error(((await res.json().catch(() => ({}))) as { error?: string }).error ?? (lang === "en" ? "Error" : "Errore"));
  return res.json();
}

/**
 * Riconoscimento dall'aspetto: la foto (ridotta) va al server, che la confronta con le foto
 * del catalogo. Serve quando l'etichetta non si legge (scritte coreane, giapponesi, stilizzate).
 * Se il servizio non c'è, nessun candidato: non è un errore per l'utente.
 */
export async function readLook(image: Blob): Promise<{ candidati: Candidate[]; incerti: boolean }> {
  const form = new FormData();
  form.append("foto", image, "confezione.jpg");
  const res = await fetch("/api/aspetto", { method: "POST", body: form }).catch(() => null);
  if (!res?.ok) return { candidati: [], incerti: false };
  return res.json();
}
