# SoS Beauty Skin

Web app (PWA) per recensioni skincare verificate: ricerca tollerante agli errori, scansione del codice a barre o riconoscimento dell'etichetta (anche prodotti aperti), recensioni con scontrino, moderazione, riassunti IA basati solo su recensioni reali.

Stack: Next.js 16 (App Router) · TypeScript · Tailwind 4 · Prisma 7 + Postgres · Supabase (Auth/Storage, opzionale in locale) · Gemini (opzionale) · Vitest · Playwright.

## Avvio in locale (nessun servizio esterno)

```bash
npm install
npm run db:local          # Postgres locale su :54329 (lascialo aperto in un terminale)
npx prisma migrate deploy
npm run import:obf        # importa prodotti skincare da Open Beauty Facts
npm run import:siti-brand # K-beauty e J-beauty dai siti ufficiali delle marche
npm run impronte-foto     # impronte visive delle foto, per riconoscere le confezioni dall'aspetto
npm run seed:demo         # facoltativo: utenti e recensioni finte
npm run dev
```

Copia `.env.example` in `.env` e usa `postgresql://postgres:postgres@localhost:54329/postgres` per `DATABASE_URL` e `DIRECT_URL`.

Senza Supabase l'accesso è in **modalità sviluppo**: basta un'email qualsiasi. Metti la tua email in `ADMIN_EMAILS` per vedere `/admin`.

Da dove vengono i dati prodotto, licenze e aggiornamento: [FONTI_DATI.md](FONTI_DATI.md).
Programmi di affiliazione (da attivare dopo l'acquisto del dominio): [AFFILIAZIONI.md](AFFILIAZIONI.md).

## Variabili d'ambiente

| Variabile | Obbligatoria | Effetto |
|---|---|---|
| `DATABASE_URL`, `DIRECT_URL` | sì | Database (pooler per l'app, diretta per le migrazioni) |
| `NEXT_PUBLIC_SITE_URL` | in produzione | URL canonico per sitemap e metadati |
| `ADMIN_EMAILS` | no | Email (separate da virgola) con accesso alla moderazione |
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` | in produzione | Login reale (magic link, Google) e storage su Supabase. Crea i bucket privati `mpf-prodotti` e `mpf-scontrini` |
| `STORAGE_BUCKET_PREFIX` | no | Prefisso dei bucket su Supabase (default `mpf-`). Le cartelle locali in `./uploads` non lo usano |
| `ALLOW_EMAIL_SIGNUP` | no | `1` apre le registrazioni via email (magic link). Spento: con l'email entrano solo gli account esistenti. Attivalo dopo aver configurato un SMTP vero |
| `GEMINI_API_KEY`, `GEMINI_MODEL` | no | Riassunti IA e lettura delle etichette dalle foto. Senza chiave i riassunti non vengono generati e le etichette sono lette con OCR sul telefono (Tesseract) |
| `AWIN_PUBLISHER_ID` | no | Trasforma i link YesStyle (e altri con merchant Awin) in link di affiliazione |
| `NEXT_PUBLIC_PLAUSIBLE_DOMAIN` | no | Analytics |
| `ALLOW_DEV_AUTH` | **mai in produzione** | Abilita il login di sviluppo in una build di produzione (solo test e2e) |

## Comandi

| Comando | Cosa fa |
|---|---|
| `npm run dev` / `build` / `start` | Next.js |
| `npm test` | Test unitari + integrazione (quelli sul DB vengono saltati se il DB non risponde) |
| `npm run test:e2e` | Playwright: build di produzione + flussi completi (serve il DB locale con catalogo) |
| `npm run lint`, `npm run typecheck` | Controlli statici |
| `npm run import:obf -- --pages 10` | Import da API OBF (limitato a ~10 pagine). Per tutto il catalogo scarica l'export CSV in `data/` e usa `-- --file data/en.openbeautyfacts.org.products.csv.gz` (opzioni `--country italy`, `--dry`) |
| `npm run import:siti-brand` | Import dai siti ufficiali di marche coreane e giapponesi (Shopify, oppure sitemap + JSON-LD) (opzioni `--brand <slug>`, `--dry`). Vedi [FONTI_DATI.md](FONTI_DATI.md) |
| `npm run impronte-foto` | Calcola le impronte visive (DINOv2, gira sul server, ~25 MB scaricati al primo uso) delle foto prodotto, usate dallo scanner per riconoscere una confezione dall'aspetto. Va rilanciato dopo ogni import; rifà solo quelle mancanti o cambiate (opzione `--limit N`) |
| `npm run nomi-originali` | Aggiunge il nome originale (coreano, giapponese) delle marche al testo di ricerca dei prodotti già in catalogo |
| `npx tsx scripts/import-siti-brand.ts --solo-popolarita` | Aggiorna recensioni e voto di YesStyle (per la pagina "Di tendenza") senza reimportare i prodotti; `--brand <slug>` per una sola marca, `--dry` per provare |
| `npm run pulisci-nomi` | Riapplica la pulizia dei nomi (es. "- 6 Colors", "(10 types)", "*renew*") ai prodotti già importati; lo slug non cambia. Con `-- --dry` mostra solo cosa cambierebbe |
| `npm run summaries` | Rigenera tutti i riassunti IA |
| `npm run seed:demo` / `-- --clean` | Aggiunge / rimuove dati demo |
| `npm run cleanup:receipts` (`-- --dry`) | Cancella i file di scontrini già moderati, orfani o in attesa da oltre 90 giorni. Da eseguire ogni giorno in produzione |
| `npm run db:migrate:new -- --name xyz` | Crea una nuova migrazione |

## Struttura

```
src/app/            pagine e route (prodotto, brand, cerca, scansiona, aggiungi, profilo, admin, api)
src/lib/search      normalizzazione query e ricerca pg_trgm con filtri/ordinamenti
src/lib/catalog     import OBF, tag pelle, EAN, slug, query prodotto
src/lib/reviews     server action recensioni, badge/punti, avviso contraffazione, servizio riassunti
src/lib/ai          prompt, schema e validazione dei riassunti, client Gemini
src/lib/spam        punteggio anti-spam
src/lib/auth        sessione (Supabase o sviluppo), azioni di login
src/lib/storage     file su Supabase Storage o ./uploads in locale
src/lib/affiliate   whitelist negozi e deep link Awin
prisma/             schema e migrazioni (incluse estensioni e indici pg_trgm)
scripts/            db locale, import OBF, seed demo, riassunti
tests/              integrazione (DB) ed e2e (Playwright)
```

## Note di sicurezza

- Prisma scavalca la Row Level Security di Supabase: i permessi sono controllati nel codice server (`requireUser`, `requireAdmin`, controllo proprietario in `/api/files`).
- Gli scontrini sono serviti solo al proprietario e agli admin, mai pubblicati, e il file viene cancellato appena moderato (resta solo l'esito).
- GDPR: dal profilo l'utente scarica i propri dati in JSON (`/api/account/export`) ed elimina l'account (recensioni, scontrini, profilo e utente Supabase).
- Limiti di frequenza su login, recensioni, prodotti, ricerca, scansione e clic. Sono in memoria: con più istanze serverless usare un archivio condiviso.
- Riconoscimento etichetta (`/api/riconosci`): le foto non vengono salvate. Senza Gemini l'OCR gira nel browser e al server arriva solo il testo.
- `/vai/...` costruisce l'URL del negozio lato server dalla whitelist: nessun open redirect.
- I riassunti IA scartano ogni punto che non cita recensioni approvate esistenti; sotto 5 recensioni non viene mostrato nulla.
