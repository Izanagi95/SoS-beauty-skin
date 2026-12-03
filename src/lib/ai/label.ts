import { z } from "zod";
import type { LlmClient } from "./llm";

/** Cosa chiediamo al modello di leggere dalla foto di una confezione. */
export const labelSchema = z.object({
  marca: z.string().max(80).nullable().optional(),
  nome: z.string().max(160).nullable().optional(),
  /** Marca e nome come sono venduti all'estero, se l'etichetta è in coreano, giapponese o cinese */
  nome_internazionale: z.string().max(200).nullable().optional(),
  /** Cifre stampate sotto il codice a barre, se leggibili */
  codice: z.string().max(40).nullable().optional(),
  testo: z.string().max(600).nullable().optional(),
  /** Prodotto riconosciuto dall'aspetto (forma, colori, logo) quando le scritte non bastano */
  aspetto: z.string().max(200).nullable().optional(),
});

export const LABEL_PROMPT = `Nella foto c'è (forse) un prodotto cosmetico o skincare, anche aperto, usato, storto o inquadrato in parte.
Leggi SOLO ciò che è scritto sulla confezione. Non indovinare prodotti che non vedi.
Rispondi in JSON: {"marca": string|null, "nome": string|null, "nome_internazionale": string|null, "codice": string|null, "testo": string|null, "aspetto": string|null}
- marca: il brand stampato
- nome: nome e linea del prodotto, come è scritto (es. "Crema idratante viso pelle secca")
- nome_internazionale: se le scritte sono in coreano, giapponese o cinese, marca e nome del prodotto come sono venduti in inglese (es. "Anua Heartleaf 77 Soothing Toner"). Solo se sei sicuro dalle scritte visibili, altrimenti null
- codice: le cifre stampate sotto il codice a barre (8, 12 o 13 cifre), se si leggono; altrimenti null
- testo: altre parole leggibili utili a riconoscerlo (max 30 parole), niente ingredienti
- aspetto: se le scritte non si leggono bene ma riconosci con sicurezza la confezione dall'aspetto (forma, colori, logo, grafica), marca e nome del prodotto in inglese; altrimenti null
Se non c'è nessun prodotto leggibile, rispondi con tutti i campi null.`;

export interface LabelReading {
  /** Testo da confrontare con il catalogo (marca, nome, nome internazionale, parole utili) */
  testo: string;
  /** Cifre del codice a barre lette dal modello, da validare */
  codice: string | null;
}

export async function readLabel(
  client: LlmClient,
  image: { data: Buffer; mime: string },
): Promise<LabelReading> {
  const parsed = labelSchema.safeParse(await client.generateJson(LABEL_PROMPT, image));
  if (!parsed.success) return { testo: "", codice: null };
  const { marca, nome, nome_internazionale, codice, testo, aspetto } = parsed.data;
  return {
    testo: [marca, nome, nome_internazionale, testo, aspetto].filter(Boolean).join(" "),
    codice: codice ?? null,
  };
}
