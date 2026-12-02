import { z } from "zod";
import type { LlmClient } from "./llm";

/** Cosa chiediamo al modello di leggere dalla foto di una confezione. */
export const labelSchema = z.object({
  marca: z.string().max(80).nullable().optional(),
  nome: z.string().max(160).nullable().optional(),
  testo: z.string().max(600).nullable().optional(),
});

export const LABEL_PROMPT = `Nella foto c'è (forse) un prodotto cosmetico o skincare, anche aperto, usato o inquadrato in parte.
Leggi SOLO ciò che è scritto sulla confezione. Non indovinare prodotti che non vedi.
Rispondi in JSON: {"marca": string|null, "nome": string|null, "testo": string|null}
- marca: il brand stampato
- nome: nome e linea del prodotto (es. "Crema idratante viso pelle secca")
- testo: altre parole leggibili utili a riconoscerlo (max 30 parole), niente ingredienti
Se non c'è nessun prodotto leggibile, rispondi con tutti i campi null.`;

/** Restituisce il testo da confrontare con il catalogo (marca + nome + parole utili). */
export async function readLabel(client: LlmClient, image: { data: Buffer; mime: string }): Promise<string> {
  const parsed = labelSchema.safeParse(await client.generateJson(LABEL_PROMPT, image));
  if (!parsed.success) return "";
  const { marca, nome, testo } = parsed.data;
  return [marca, nome, testo].filter(Boolean).join(" ");
}
