# Piano di sviluppo software: app recensioni reali (MVP skincare)

## Stack tecnico

| Componente | Scelta |
|---|---|
| Framework | Next.js (App Router) + TypeScript |
| UI | Tailwind CSS + shadcn/ui |
| Database / Auth / Storage | Supabase (Postgres) |
| ORM / migrazioni | Prisma (schema in `prisma/schema.prisma`, migrazioni con `prisma migrate`) |
| Ricerca | Postgres `pg_trgm` + full‑text search |
| IA | API LLM (Gemini Flash‑Lite o simile), output JSON validato con Zod |
| Scansione codici | `BarcodeDetector` API con fallback `@zxing/browser` |
| Dati prodotti | Open Beauty Facts (dump CSV/JSONL + API) |
| Test | Vitest (unit) + Playwright (e2e) |
| Hosting | Cloudflare Pages/Workers o Vercel |

## Struttura del progetto

```
src/
  app/
    page.tsx                    # home: ricerca + pulsante scansione
    prodotto/[slug]/page.tsx    # scheda prodotto
    brand/[slug]/page.tsx       # scheda brand
    cerca/page.tsx              # risultati + filtri
    scansiona/page.tsx          # fotocamera
    aggiungi/page.tsx           # nuovo prodotto (2 foto)
    admin/                      # moderazione
    api/
      search/route.ts           # autocompletamento
      reviews/route.ts
      summaries/route.ts
  lib/
    db/                         # client Supabase, query tipizzate
    search/                     # normalizzazione query, ranking
    ai/                         # prompt, schema Zod, chiamate LLM
    barcode/                    # wrapper scansione
    spam/                       # regole anti-spam
  components/
scripts/
  import-obf.ts                 # import Open Beauty Facts
supabase/
  migrations/
```

## Modello dati

```sql
brands      (id, nome, slug, sito_ufficiale)
products    (id, ean unique, nome, slug, brand_id, categoria, ingredienti,
             immagine_url, fonte enum('obf','utente'), stato, creato_il)
offers      (id, product_id, negozio, url, prezzo, aggiornato_il)
reviews     (id, product_id, user_id, voto 1-5, testo, mesi_utilizzo,
             verificata bool, stato enum('in_attesa','approvata','rifiutata'),
             spam_score, creato_il)
receipts    (id, review_id, file_path, esito, note)          -- bucket privato
summaries   (product_id pk, pro jsonb, contro jsonb, difetti jsonb,
             avviso_contraffazione bool, n_recensioni, generato_il)
profiles    (user_id pk, punti, badge text[], ruolo enum('utente','admin'))
```

Indici: `gin (nome gin_trgm_ops)` su products e brands, `products(ean)`, `reviews(product_id, stato)`.
Prisma si collega come utente del database e ignora la Row Level Security: i permessi (recensioni modificabili solo dal proprietario, scontrini visibili solo a proprietario e admin) vanno controllati nel codice server. Supabase resta per Auth e Storage. Gli indici `pg_trgm` e la funzione di ricerca vanno in una migrazione SQL personalizzata.

---

## Milestone

> **Stato (2 dicembre 2026):** M1–M8 sviluppate e testate in locale. Restano da fare solo le parti che richiedono account esterni: progetto Supabase (login reale e storage), chiave Gemini, deploy, Awin, analytics.

### M1: setup (2–3 giorni)
- [ ] Progetto Next.js + TypeScript + Tailwind + ESLint/Prettier
- [ ] Progetto Supabase, prime migrazioni, tipi generati
- [ ] Vitest + Playwright configurati, CI con lint + test
- [ ] Deploy di anteprima funzionante

### M2: catalogo prodotti (1 settimana)
- [ ] `scripts/import-obf.ts`: filtra il dump di OBF (categoria, lingua, foto presenti), normalizza brand, genera slug, upsert idempotente
- [ ] Pagina prodotto: foto, ingredienti, offerte, sezione recensioni (vuota), riassunto (se presente)
- [ ] Pagina brand: elenco prodotti ordinabile
- [ ] Rendering statico/ISR, `generateMetadata`, sitemap, dati strutturati `Product`, Open Graph
- [ ] Pulsante "Condividi" con Web Share API e fallback copia link

### M3: ricerca (1 settimana)
- [ ] Funzione SQL `search_products(q, limit)` con `similarity()` + prefisso + full‑text, ranking combinato
- [ ] Normalizzazione query: minuscole, accenti, spazi
- [ ] `/api/search` con cache, debounce lato client (~150 ms), attivo dalla 3ª lettera
- [ ] Autocompletamento con miniature, navigazione da tastiera
- [ ] Pagina risultati con filtri (tipo di pelle, senza profumo, prezzo) e ordinamenti (voto verificato, meno difetti, prezzo)
- [ ] Test: casi con errori di battitura ("niveaa", "la roche posey")

### M4: scansione e aggiunta prodotti (1 settimana)
- [ ] Componente scanner: `BarcodeDetector` se disponibile, altrimenti ZXing; gestione permessi fotocamera
- [ ] EAN trovato → redirect alla scheda; non trovato → lookup API OBF → altrimenti modulo "Aggiungi"
- [ ] Modulo "Aggiungi": 2 foto (fronte, retro), compressione lato client, upload su Storage, prodotto in stato `in_attesa`
- [ ] Inserimento manuale dell'EAN come fallback

### M5: account e recensioni (1,5 settimane)
- [ ] Auth Supabase (magic link + Google), registrazione richiesta solo al momento di scrivere/salvare
- [ ] Modulo recensione: voto, testo, mesi di utilizzo, validazione con Zod
- [ ] Upload scontrino in bucket privato → recensione marcata come "da verificare"
- [ ] Punti e badge calcolati da trigger o job
- [ ] Regole anti-spam in `lib/spam`: lunghezza minima, testo generico, duplicati (similarità), frequenza per utente → `spam_score`

### M6: pannello admin (1 settimana)
- [ ] Accesso protetto da `ruolo = 'admin'`
- [ ] Code: recensioni, scontrini (con anteprima immagine), prodotti aggiunti
- [ ] Azioni approva/rifiuta con nota; ricalcolo del riassunto dopo l'approvazione

### M7: riassunti IA (1 settimana)
- [ ] Schema Zod: `{ pro: [{testo, n}], contro: [...], difetti_lungo_termine: [...], avviso_contraffazione }`, massimo 3 voci ciascuno
- [ ] Prompt che riceve solo recensioni approvate (con id) e deve citare gli id a supporto di ogni punto; scarta i punti senza riferimenti validi
- [ ] Soglia minima (es. 5 recensioni approvate), altrimenti nessun riassunto
- [ ] Generazione asincrona dopo un'approvazione, salvata in `summaries` (mai a ogni visita)
- [ ] Controllo parole chiave sulle ultime 30 recensioni per l'avviso giallo
- [ ] Test con recensioni fittizie e risposte LLM mockate

### M8: rifinitura (1 settimana)
- [ ] PWA: manifest, icone, installabilità
- [ ] Performance: immagini ottimizzate, Lighthouse ≥ 90 su mobile
- [ ] Accessibilità di base, stati di caricamento/errore/vuoto
- [ ] Analytics (Plausible/Umami) con eventi: ricerca, scansione, clic sulle offerte, recensione inviata
- [ ] Test e2e dei flussi principali: cerca → scheda; scansiona → scheda; registrati → recensisci

---

## Sviluppi successivi
1. Ricerca conversazionale: LLM che traduce la frase in filtri strutturati, poi query SQL
2. Cartelle salvate e cronologia
3. Avvisi prezzo (job periodico sui feed delle offerte + notifiche)
4. Confronto affiancato tra prodotti
5. Nuove categorie (Open Food Facts)
6. App native (Capacitor o React Native) riusando le API esistenti

**Durata stimata:** circa 7–8 settimane part-time per M1–M8.
