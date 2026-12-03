import { clientIp, rateLimit, sniffMime } from "@/lib/security";
import { clip } from "@/lib/vision/clip";
import { matchLook } from "@/lib/vision/match";

/** Il modello di visione gira in Node (onnxruntime), non nell'edge runtime. */
export const runtime = "nodejs";

const MAX_IMAGE_BYTES = 1.5 * 1024 * 1024;

/**
 * Riconoscimento dall'aspetto della confezione: confronta la foto con le foto del catalogo
 * (impronte visive calcolate da `npm run impronte-foto`). La foto non viene salvata.
 * Risposta: { candidati: [{ slug, nome, brand, immagineUrl, score }], incerti }
 */
export async function POST(req: Request) {
  if (!rateLimit(`aspetto:${clientIp(req.headers)}`, 30, 60_000)) {
    return Response.json({ error: "Troppe richieste, rallenta un attimo" }, { status: 429 });
  }
  const length = Number(req.headers.get("content-length") ?? "0");
  if (!length || length > MAX_IMAGE_BYTES + 64 * 1024) {
    return Response.json({ error: "Richiesta troppo grande o vuota" }, { status: 413 });
  }
  const file = (await req.formData().catch(() => null))?.get("foto");
  if (!(file instanceof File) || file.size === 0 || file.size > MAX_IMAGE_BYTES) {
    return Response.json({ error: "Foto mancante o troppo grande" }, { status: 400 });
  }
  const data = new Uint8Array(await file.arrayBuffer());
  const mime = sniffMime(data);
  if (mime !== "image/jpeg" && mime !== "image/png" && mime !== "image/webp") {
    return Response.json({ error: "Il file non è un'immagine valida" }, { status: 400 });
  }
  try {
    const vector = await (await clip()).embed(data);
    const result = await matchLook(vector);
    return Response.json(result, { headers: { "cache-control": "no-store" } });
  } catch {
    return Response.json({ error: "Riconoscimento visivo non disponibile" }, { status: 502 });
  }
}
