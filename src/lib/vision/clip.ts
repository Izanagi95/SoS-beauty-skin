import "server-only";

/**
 * Impronte visive delle foto con DINOv2 (modello aperto, gira sul server senza servizi esterni).
 * Due foto della stessa confezione hanno impronte vicine anche se cambiano luce, angolo o sfondo.
 * Scelto confrontando CLIP B/32, CLIP B/16, DINOv2 small e base su foto simulate del catalogo:
 * DINOv2 small trova il prodotto giusto al primo posto più spesso (86%, 95% tra i primi 3)
 * e separa meglio i casi sicuri da quelli dubbi.
 */
export const CLIP_MODEL = "Xenova/dinov2-small";
/** Nome salvato con ogni impronta: se cambia modello, le impronte vanno ricalcolate. */
export const CLIP_MODEL_TAG = "dinov2-small-q8";

type Clip = {
  embed: (image: Blob | Uint8Array) => Promise<Float32Array>;
};

let loading: Promise<Clip> | null = null;

async function load(): Promise<Clip> {
  const { AutoProcessor, AutoModel, RawImage } = await import("@huggingface/transformers");
  const processor = await AutoProcessor.from_pretrained(CLIP_MODEL);
  const model = await AutoModel.from_pretrained(CLIP_MODEL, { dtype: "q8" });
  return {
    async embed(image) {
      const blob = image instanceof Blob ? image : new Blob([image as BlobPart]);
      const raw = await RawImage.fromBlob(blob);
      const { last_hidden_state } = await model(await processor(raw));
      // Token [CLS]: il primo vettore dell'ultimo strato riassume tutta l'immagine
      const dim = last_hidden_state.dims[2];
      return normalize(new Float32Array((last_hidden_state.data as Float32Array).slice(0, dim)));
    },
  };
}

/** Carica il modello una volta sola (circa 25 MB, scaricati e messi in cache al primo uso). */
export function clip(): Promise<Clip> {
  loading ??= load().catch((e) => {
    loading = null;
    throw e;
  });
  return loading;
}

export function normalize(v: Float32Array): Float32Array {
  let n = 0;
  for (const x of v) n += x * x;
  n = Math.sqrt(n) || 1;
  return v.map((x) => x / n);
}

/** Similarità coseno tra vettori già normalizzati (1 = identici). */
export function cosine(a: Float32Array, b: Float32Array): number {
  let s = 0;
  for (let i = 0; i < a.length; i++) s += a[i] * b[i];
  return s;
}

export const toBytes = (v: Float32Array): Uint8Array<ArrayBuffer> =>
  new Uint8Array(v.slice().buffer);
export const fromBytes = (b: Uint8Array) =>
  new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength));
