import { env } from "@/lib/env";

export interface LlmClient {
  /** Restituisce il JSON prodotto dal modello (non validato). */
  generateJson(prompt: string, image?: { data: Buffer; mime: string }): Promise<unknown>;
}

/** Client Gemini via REST (nessun SDK necessario). */
export const geminiClient: LlmClient = {
  async generateJson(prompt, image) {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${env.geminiModel}:generateContent`;
    const res = await fetch(url, {
      method: "POST",
      headers: { "content-type": "application/json", "x-goog-api-key": env.geminiApiKey },
      body: JSON.stringify({
        contents: [
          {
            role: "user",
            parts: [
              ...(image ? [{ inline_data: { mime_type: image.mime, data: image.data.toString("base64") } }] : []),
              { text: prompt },
            ],
          },
        ],
        generationConfig: { responseMimeType: "application/json", temperature: 0.2 },
      }),
      signal: AbortSignal.timeout(30_000),
    });
    if (!res.ok) throw new Error(`Gemini ${res.status}: ${await res.text()}`);
    const data = (await res.json()) as {
      candidates?: { content?: { parts?: { text?: string }[] } }[];
    };
    const text = data.candidates?.[0]?.content?.parts?.map((p) => p.text ?? "").join("") ?? "";
    return JSON.parse(text);
  },
};
