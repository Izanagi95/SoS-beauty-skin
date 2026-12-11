import "server-only";
import { randomUUID } from "node:crypto";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { features } from "@/lib/env";
import { supabaseAdmin } from "@/lib/auth/supabase";
import { sniffMime } from "@/lib/security";

/**
 * Due bucket:
 * - "prodotti": foto pubbliche dei prodotti aggiunti dagli utenti
 * - "scontrini": privato, visibile solo a proprietario e admin
 * Con Supabase usa Supabase Storage, altrimenti la cartella locale ./uploads.
 * Su Supabase i bucket hanno un prefisso (STORAGE_BUCKET_PREFIX, default "mpf-")
 * per non scontrarsi con altre app dello stesso progetto: "mpf-prodotti", "mpf-scontrini".
 */
export type Bucket = "prodotti" | "scontrini";

/** Nome reale del bucket su Supabase Storage. */
export function storageBucket(bucket: Bucket): string {
  return `${process.env.STORAGE_BUCKET_PREFIX ?? "mpf-"}${bucket}`;
}

const ALLOWED = new Map([
  ["image/jpeg", "jpg"],
  ["image/png", "png"],
  ["image/webp", "webp"],
  ["application/pdf", "pdf"],
]);
export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;

const LOCAL_ROOT = path.resolve("uploads");

/** Errore mostrato all'utente: `message` in italiano, `en` in inglese (usare t(e.message, e.en)). */
export class UploadError extends Error {
  constructor(
    message: string,
    readonly en: string,
  ) {
    super(message);
  }
}

export function validateUpload(file: File, allowPdf = false): string {
  const ext = ALLOWED.get(file.type);
  if (!ext || (ext === "pdf" && !allowPdf)) throw new UploadError("Formato file non supportato", "Unsupported file format");
  if (file.size === 0) throw new UploadError("File vuoto", "Empty file");
  if (file.size > MAX_UPLOAD_BYTES) throw new UploadError("File troppo grande (max 5 MB)", "File too large (max 5 MB)");
  return ext;
}

/** Salva il file e restituisce il percorso interno al bucket. */
export async function saveFile(bucket: Bucket, file: File, prefix: string, allowPdf = false): Promise<string> {
  validateUpload(file, allowPdf);
  const bytes = Buffer.from(await file.arrayBuffer());
  // Il tipo dichiarato dal browser non basta: controlla i primi byte
  const real = sniffMime(bytes);
  const ext = real ? ALLOWED.get(real) : undefined;
  if (!real || !ext || (ext === "pdf" && !allowPdf)) throw new UploadError("Il file non è un'immagine valida", "The file isn't a valid image");
  const key = `${prefix}/${randomUUID()}.${ext}`;

  if (features.supabase) {
    const { error } = await supabaseAdmin().storage.from(storageBucket(bucket)).upload(key, bytes, { contentType: real });
    if (error) throw new Error(`Upload fallito: ${error.message}`);
    return key;
  }
  const dest = path.join(LOCAL_ROOT, bucket, key);
  await mkdir(path.dirname(dest), { recursive: true });
  await writeFile(dest, bytes);
  return key;
}

/** Cancella un file. Non fallisce se il file non esiste già più. */
export async function deleteFile(bucket: Bucket, key: string): Promise<void> {
  if (!key || key.includes("..")) return;
  if (features.supabase) {
    const { error } = await supabaseAdmin().storage.from(storageBucket(bucket)).remove([key]);
    if (error) throw new Error(`Cancellazione fallita: ${error.message}`);
    return;
  }
  await rm(path.join(LOCAL_ROOT, bucket, key), { force: true });
}

/** URL per mostrare un file. Le foto prodotto sono pubbliche, gli scontrini passano da /api/files. */
export function publicUrl(bucket: Bucket, key: string): string {
  return `/api/files/${bucket}/${key}`;
}

export async function readStoredFile(bucket: Bucket, key: string): Promise<{ bytes: Buffer; type: string } | null> {
  if (key.includes("..")) return null;
  const ext = key.split(".").pop() ?? "";
  const type = [...ALLOWED].find(([, e]) => e === ext)?.[0] ?? "application/octet-stream";
  if (features.supabase) {
    const { data, error } = await supabaseAdmin().storage.from(storageBucket(bucket)).download(key);
    if (error || !data) return null;
    return { bytes: Buffer.from(await data.arrayBuffer()), type };
  }
  try {
    return { bytes: await readFile(path.join(LOCAL_ROOT, bucket, key)), type };
  } catch {
    return null;
  }
}
