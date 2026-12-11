"use client";

import { cleanEan, isValidEan } from "@/lib/catalog/ean";

/**
 * Apre una foto (fotocamera o galleria) come bitmap, già raddrizzata secondo i dati EXIF.
 * Se il browser non decodifica il formato con createImageBitmap (es. HEIC su alcuni browser),
 * prova con un elemento <img>, che su Safari lo supporta.
 */
export async function loadPhoto(file: Blob): Promise<ImageBitmap> {
  try {
    return await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    const url = URL.createObjectURL(file);
    try {
      const img = new Image();
      img.src = url;
      await img.decode();
      return await createImageBitmap(img);
    } finally {
      URL.revokeObjectURL(url);
    }
  }
}

/** Disegna la bitmap su un canvas (lato lungo max `maxSide`), ruotata di `deg` gradi. */
function toCanvas(bitmap: ImageBitmap, maxSide: number, deg = 0): HTMLCanvasElement {
  const k = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const w = Math.round(bitmap.width * k);
  const h = Math.round(bitmap.height * k);
  const turned = deg % 180 !== 0;
  const canvas = document.createElement("canvas");
  canvas.width = turned ? h : w;
  canvas.height = turned ? w : h;
  const ctx = canvas.getContext("2d")!;
  ctx.translate(canvas.width / 2, canvas.height / 2);
  ctx.rotate((deg * Math.PI) / 180);
  ctx.drawImage(bitmap, -w / 2, -h / 2, w, h);
  return canvas;
}

/**
 * Cerca un codice a barre nella foto: prima con il lettore nativo del browser, poi con ZXing,
 * anche ruotando la foto (codici in verticale sui flaconi). null se non c'è un EAN/UPC valido.
 */
export async function findBarcode(bitmap: ImageBitmap): Promise<string | null> {
  if (window.BarcodeDetector) {
    try {
      const detector = new window.BarcodeDetector({
        formats: ["ean_13", "ean_8", "upc_a", "upc_e"],
      });
      // Il lettore nativo gestisce da solo la rotazione
      for (const c of await detector.detect(bitmap)) {
        const code = cleanEan(c.rawValue);
        if (isValidEan(code)) return code;
      }
    } catch {
      /* formato non supportato dal lettore nativo: si prova con ZXing */
    }
  }
  const { BrowserMultiFormatReader } = await import("@zxing/browser");
  const { DecodeHintType, BarcodeFormat } = await import("@zxing/library");
  const hints = new Map<unknown, unknown>([
    [
      DecodeHintType.POSSIBLE_FORMATS,
      [BarcodeFormat.EAN_13, BarcodeFormat.EAN_8, BarcodeFormat.UPC_A, BarcodeFormat.UPC_E],
    ],
    [DecodeHintType.TRY_HARDER, true],
  ]);
  const reader = new BrowserMultiFormatReader(hints as Map<never, never>);
  for (const [side, deg] of [
    [1600, 0],
    [1600, 90],
    [1000, 0],
  ] as const) {
    try {
      const code = cleanEan(reader.decodeFromCanvas(toCanvas(bitmap, side, deg)).getText());
      if (isValidEan(code)) return code;
    } catch {
      /* nessun codice a questa scala o rotazione */
    }
  }
  return null;
}

/** JPEG ridotto per la lettura dell'etichetta (IA o OCR). Più grande del fotogramma video: le scritte piccole restano leggibili. */
export function photoToJpeg(bitmap: ImageBitmap, maxSide = 1600): Promise<Blob | null> {
  const canvas = toCanvas(bitmap, maxSide);
  return new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.85));
}
