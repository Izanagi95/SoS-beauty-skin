import { readLabel } from "@/lib/ai/label";
import { geminiClient } from "@/lib/ai/llm";
import { features } from "@/lib/env";
import { lookupEan } from "@/lib/catalog/lookup";
import { matchLabel } from "@/lib/search/label";
import { findEansInText } from "@/lib/search/label-text";
import { isLang, makeT, type T } from "@/lib/i18n/locales";
import { clientIp, rateLimit, sniffMime } from "@/lib/security";

const MAX_IMAGE_BYTES = 1.5 * 1024 * 1024;

/**
 * Riconoscimento dall'etichetta. Due modalità:
 * - JSON { testo }: testo già letto sul telefono (OCR locale) → confronto col catalogo
 * - multipart "foto": immagine letta da Gemini (solo se configurato). La foto non viene salvata.
 * Se nel testo (o tra le cifre lette dall'IA sotto le barre) c'è un codice a barre valido, si usa quello.
 * La lingua dei messaggi d'errore arriva dal client in ?lang=en (questa route non passa dal proxy).
 * Risposta: { letto, codice?, slug?, candidati: [{ slug, nome, brand, immagineUrl, score }], incerti }
 */
export async function POST(req: Request) {
  const l = new URL(req.url).searchParams.get("lang");
  const t = makeT(isLang(l) ? l : "it");
  const ip = clientIp(req.headers);
  // Rifiuta subito i corpi troppo grandi, prima di leggerli in memoria
  const length = Number(req.headers.get("content-length") ?? "0");
  if (!length || length > MAX_IMAGE_BYTES + 64 * 1024) {
    return Response.json({ error: t("Richiesta troppo grande o vuota", "Request too large or empty") }, { status: 413 });
  }
  const type = req.headers.get("content-type") ?? "";
  let text = "";
  let codiceAi: string | null = null;

  if (type.includes("application/json")) {
    if (!rateLimit(`riconosci-testo:${ip}`, 60, 60_000)) return tooMany(t);
    const body = (await req.json().catch(() => null)) as { testo?: unknown } | null;
    text = typeof body?.testo === "string" ? body.testo.slice(0, 2000) : "";
  } else if (type.includes("multipart/form-data")) {
    if (!features.ai)
      return Response.json({ error: t("Riconoscimento da foto non configurato", "Photo recognition isn't configured") }, { status: 501 });
    // Ogni foto costa una chiamata all'IA: limite più stretto
    if (!rateLimit(`riconosci-foto:${ip}`, 20, 60_000)) return tooMany(t);
    const file = (await req.formData().catch(() => null))?.get("foto");
    if (!(file instanceof File) || file.size === 0 || file.size > MAX_IMAGE_BYTES) {
      return Response.json({ error: t("Foto mancante o troppo grande", "Photo missing or too large") }, { status: 400 });
    }
    const data = Buffer.from(await file.arrayBuffer());
    const mime = sniffMime(data);
    if (mime !== "image/jpeg" && mime !== "image/png" && mime !== "image/webp") {
      return Response.json({ error: t("Il file non è un'immagine valida", "The file isn't a valid image") }, { status: 400 });
    }
    try {
      ({ testo: text, codice: codiceAi } = await readLabel(geminiClient, { data, mime }));
    } catch {
      return Response.json({ error: t("Riconoscimento non disponibile, riprova", "Recognition unavailable, please try again") }, { status: 502 });
    }
  } else {
    return Response.json({ error: t("Formato richiesta non supportato", "Unsupported request format") }, { status: 415 });
  }

  const letto = text.slice(0, 200);
  const headers = { "cache-control": "no-store" };
  // Codice a barre scritto in cifre: è il riconoscimento più sicuro
  const codici = findEansInText(`${codiceAi ?? ""}\n${text}`);
  for (const codice of codici) {
    const r = await lookupEan(codice);
    if (r.status === "trovato") {
      return Response.json(
        { letto, codice, slug: r.slug, candidati: [], incerti: false },
        { headers },
      );
    }
  }

  const { candidati, incerti } = await matchLabel(text);
  return Response.json({ letto, codice: codici[0] ?? null, candidati, incerti }, { headers });
}

function tooMany(t: T) {
  return Response.json({ error: t("Troppe richieste, rallenta un attimo", "Too many requests, slow down a moment") }, { status: 429 });
}
