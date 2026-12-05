# Fonti dei dati prodotto

Da dove vengono i prodotti del catalogo, con quale licenza e come si aggiornano.
La colonna `products.fonte` dice da quale fonte arriva ogni prodotto. `products.fonte_url` è la pagina di origine, valorizzata per i prodotti presi dai siti delle marche.

| `fonte` | Fonte | Codice a barre | Licenza / condizioni | Comando |
|---|---|---|---|---|
| `obf` | [Open Beauty Facts](https://world.openbeautyfacts.org) | sì | [ODbL](https://opendatacommons.org/licenses/odbl/1-0/) (dati) e CC BY-SA (foto): citare la fonte, condividere allo stesso modo | `npm run import:obf` |
| `sito_brand` | Siti ufficiali delle marche: negozi Shopify (`/products.json`) e altri siti (sitemap + dati strutturati JSON-LD) | Shopify no, gli altri spesso sì | Dati e foto restano delle marche: li mostriamo citando la fonte con link alla pagina originale | `npm run import:siti-brand` |
| `rivenditore` | Rivenditori internazionali (YesStyle, Blooming Koco) per le marche con il sito solo in coreano | a volte | Dati e foto del rivenditore: li mostriamo citando la fonte con link alla pagina | `npm run import:siti-brand` |
| `utente` | Prodotti aggiunti dagli utenti (2 foto, moderati) | sì | Contenuto degli utenti, secondo i termini del sito | — |

## 1. Open Beauty Facts (`obf`)

Database collaborativo e aperto di cosmetici di tutto il mondo.

- **Import completo:** scarica l'export CSV `en.openbeautyfacts.org.products.csv.gz` in `data/` (cartella non versionata) e lancia `npm run import:obf -- --file data/en.openbeautyfacts.org.products.csv.gz`.
- **Ricerca in tempo reale:** se un codice scansionato non è nel database, l'app lo cerca subito sull'API di OBF (`src/lib/catalog/lookup.ts`).
- **Normalizzazione:** `src/lib/catalog/obf.ts`. Tiene solo la skincare, toglie le emoji dai nomi, deduce categoria, tipi di pelle e "senza profumo".
- **Limite:** i prodotti sono quasi tutti occidentali. Nel CSV ci sono solo circa 57 prodotti venduti in Corea e 76 in Giappone su 81.655.

## 2. Siti ufficiali delle marche (`sito_brand`)

Servono a coprire la K-beauty e la J-beauty, che mancano su OBF.
Due modi, scelti marca per marca in `BRAND_SITES` (`scripts/import-siti-brand.ts`):

- **Shopify:** molte marche hanno un negozio Shopify, che pubblica il catalogo in JSON su `https://<dominio>/products.json`. Il `robots.txt` di questi negozi non blocca quel percorso. Questi negozi non danno il codice a barre.
- **Sitemap + JSON-LD:** per i siti non Shopify. Lo script legge la sitemap dei prodotti, scarta gli indirizzi vietati dal `robots.txt` e apre ogni pagina con una pausa di 1,5 secondi. Da ogni pagina prende i dati strutturati schema.org `Product` (nome, foto, descrizione), che i siti pubblicano per Google. Quando c'è, prende anche il **codice a barre** (`gtin`, o uno `sku` che è un EAN/UPC valido). Il codice si trova in `src/lib/catalog/jsonld.ts`.

- **Marche e domini:** sono elencati in `BRAND_SITES` in `scripts/import-siti-brand.ts`. Ogni marca ha anche il paese di origine (`brands.paese`: `KR` o `JP`). Oggi sono:

  | Marca | Sito | Metodo | Paese | Prodotti importati* |
  |---|---|---|---|---|
  | COSRX | [www.cosrx.com](https://www.cosrx.com) | Shopify | KR | 88 |
  | Beauty of Joseon | [beautyofjoseon.com](https://beautyofjoseon.com) | Shopify | KR | 17 |
  | Anua | [anua.global](https://anua.global) | Shopify | KR | 56 |
  | SKIN1004 | [skin1004.com](https://skin1004.com) | Shopify | KR | 57 |
  | Torriden | [torriden.us](https://torriden.us) | Shopify | KR | 47 |
  | iUNIK | [iunik.com](https://iunik.com) | Shopify | KR | 34 |
  | Mixsoon | [mixsoon.us](https://mixsoon.us) | Shopify | KR | 89 |
  | Haruharu Wonder | [haruharuwonder.com](https://haruharuwonder.com) | Shopify | KR | 27 |
  | AXIS-Y | [axis-y.com](https://axis-y.com) | Shopify | KR | 29 |
  | Medicube | [medicube.us](https://medicube.us) | Shopify | KR | 90 |
  | TIRTIR | [tirtir.us](https://tirtir.us) | Shopify | KR | 48 |
  | Round Lab | [roundlab.com](https://roundlab.com) | Shopify | KR | 75 |
  | Manyo | [manyo.us](https://manyo.us) | Shopify | KR | 24 |
  | d'Alba | [dalba.com](https://dalba.com) | Shopify | KR | 26 |
  | Dear, Klairs | [klairs.com](https://klairs.com) | Shopify | KR | 63 |
  | Missha | [misshaus.com](https://misshaus.com) | Shopify | KR | 69 |
  | Neogen | [neogenlab.us](https://neogenlab.us) | Shopify | KR | 100 |
  | heimish | [heimish.us](https://heimish.us) | Shopify | KR | 35 |
  | Medi-Peel | [medipeel.us](https://medipeel.us) | Shopify | KR | 18 |
  | celimax | [celimax.us](https://celimax.us) | Shopify | KR | 30 |
  | Thank You Farmer | [thankyoufarmer.us](https://thankyoufarmer.us) | Shopify | KR | 28 |
  | Jumiso | [jumiso.us](https://jumiso.us) | Shopify | KR | 19 |
  | Tocobo | [tocobo.us](https://tocobo.us) | Shopify | KR | 15 |
  | Mediheal | [mediheal.com](https://mediheal.com) | Shopify | KR | 70 |
  | numbuzin | [numbuzinus.com](https://numbuzinus.com) | Shopify | KR | 32 |
  | DHC | [www.dhccare.com](https://www.dhccare.com) | Shopify | JP | 70 |
  | Hada Labo Tokyo | [hadalabotokyo.com](https://hadalabotokyo.com) | Shopify | JP | 12 |
  | SK-II | [sk-ii.com](https://sk-ii.com) | Shopify | JP | 17 |
  | FANCL | [fancl.com](https://fancl.com) | Shopify | JP | 22 |
  | Decorté | [decortecosmetics.com](https://decortecosmetics.com) | Shopify | JP | 76 |
  | Holika Holika | [holikaholika.com](https://holikaholika.com) | Shopify | KR | 35 |
  | Tonymoly | [tonymoly.us](https://tonymoly.us) | Shopify | KR | 118 |
  | Nature Republic | [naturerepublic.us](https://naturerepublic.us) | Shopify | KR | 51 |
  | Pyunkang Yul | [pyunkangyulglobal.com](https://pyunkangyulglobal.com) | Shopify | KR | 72 |
  | It's Skin | [itsskin.us](https://itsskin.us) | Shopify | KR | 6 |
  | Whamisa | [whamisa.com](https://whamisa.com) | Shopify | KR | 33 |
  | Abib | [en.abib.com](https://en.abib.com) | Shopify | KR | 73 |
  | Rovectin | [rovectin.com](https://rovectin.com) | Shopify | KR | 28 |
  | Beplain | [beplainglobal.com](https://beplainglobal.com) | Shopify | KR | 14 |
  | Cell Fusion C | [cellfusionc.com](https://cellfusionc.com) | Shopify | KR | 37 |
  | CNP | [cnpusa.com](https://cnpusa.com) | Shopify | KR | 5 |
  | Kaine | [kaine.com](https://kaine.com) | Shopify | KR | 18 |
  | Papa Recipe | [paparecipeglobal.com](https://paparecipeglobal.com) | Shopify | KR | 54 |
  | Tiam | [tiamglobal.com](https://tiamglobal.com) | Shopify | KR | 26 |
  | By Wishtrend | [bywishtrend.com](https://bywishtrend.com) | Shopify | KR | 16 |
  | Sungboon Editor | [sungbooneditor.com](https://sungbooneditor.com) | Shopify | KR | 43 |
  | Banobagi | [banobagiskin.com](https://banobagiskin.com) | Shopify | KR | 16 |
  | SNP | [snpbeauty.com](https://snpbeauty.com) | Shopify | KR | 22 |
  | Dr. Different | [drdifferent.us](https://drdifferent.us) | Shopify | KR | 11 |
  | Aprilskin | [aprilskin.us](https://aprilskin.us) | Shopify | KR | 22 |
  | Arencia | [arencia.us](https://arencia.us) | Shopify | KR | 27 |
  | Cos De BAHA | [cosdebaha.com](https://cosdebaha.com) | Shopify | KR | 28 |
  | Dermafirm | [dermafirmusa.com](https://dermafirmusa.com) | Shopify | KR | 116 |
  | Innisfree | [us.innisfree.com](https://us.innisfree.com) | Shopify | KR | 42 |
  | Laneige | [us.laneige.com](https://us.laneige.com) | Shopify | KR | 29 |
  | Sekkisei | [sekkiseibeauty.com](https://sekkiseibeauty.com) | Shopify | JP | 50 |
  | Koh Gen Do | [kohgendocosmetics.com](https://kohgendocosmetics.com) | Shopify | JP | 34 |
  | Lululun | [lululunusa.com](https://lululunusa.com) | Shopify | JP | 18 |
  | Sana | [sanausa.com](https://sanausa.com) | Shopify | JP | 6 |
  | Dr. Jart+ | [drjart.com](https://drjart.com) | Sitemap + JSON-LD | KR | 77 |
  | Coxir | [coxir.com](https://coxir.com) | Sitemap + JSON-LD | KR | 36 |
  | Shiseido | [www.shiseido.com](https://www.shiseido.com) | Sitemap + JSON-LD | JP | 69 (44 con codice a barre) |
  | Bioré | [us.biore.com](https://us.biore.com) | Sitemap + JSON-LD | JP | 14 (14 con codice a barre) |
  | Curél | [us.curel.com](https://us.curel.com) | Sitemap + JSON-LD | JP | 17 (16 con codice a barre) |

  \* Conteggio del 3 dicembre 2026, dopo i filtri: 2646 prodotti da 64 marche (52 coreane, 12 giapponesi), di cui 74 con codice a barre. Cambia a ogni import, perché i cataloghi delle marche cambiano.
- **Normalizzazione:** `src/lib/catalog/shopify.ts`, gli stessi filtri per entrambi i metodi.
  - Scarta set, duo, kit, omaggi, campioncini, accessori, merchandising e trucco.
  - Pulisce i titoli dalle promozioni (`[BOGO]`, `TOP 4 |`, `(+ Free Gift)`), dalle emoji, dai formati (`50ml`, `3.38 fl.oz.`), dalle tonalità (`No. 17`) e dai suffissi regionali (`- EU`).
  - Unisce i doppioni: stessa marca e stesso nome pulito danno lo stesso slug.
  - Usa la prima foto (per Shopify dal CDN, ridimensionata a 600 px).
  - Se il codice a barre è già in catalogo (per esempio da Open Beauty Facts), completa quel prodotto con sito di origine, foto e ingredienti mancanti invece di crearne un doppione.
  - Prende gli ingredienti solo se la descrizione contiene una vera lista INCI, cosa che succede di rado.
- **Cosa manca:** i negozi Shopify **non pubblicano il codice a barre**. Per questo questi prodotti si trovano con la ricerca, ma la prima scansione non li riconosce. Quando un utente scansiona un codice sconosciuto, l'app propone i prodotti già in catalogo, e l'utente può collegarlo con "È questo?". Da quel momento il codice è riconosciuto per tutti.
- **Aggiornamento:** `npm run import:siti-brand` (opzioni `--brand <slug>` e `--dry`). È idempotente: aggiorna per codice a barre o per slug. Fa pause tra le richieste e aspetta se il sito risponde 429. Shiseido, Bioré e Curél leggono una pagina alla volta e richiedono qualche minuto ciascuno.
- **Come sono state trovate le marche:** partendo da una lista di circa 230 marche coreane e giapponesi, uno script ha provato per ognuna i domini più probabili (`marca.com`, `marca.us`, `marcaglobal.com`, `us.marca.com`, `marca.co.kr`, `marca.jp`…). Per ogni dominio ha cercato un catalogo Shopify o una sitemap con dati strutturati. Poi i siti trovati sono stati controllati a mano: marca giusta, solo skincare, nomi in inglese.
- **Siti provati e scartati:**
  - **Bloccano le pagine prodotto** (errore 429 da Cloudflare anche andando piano): Sulwhasoo. Di Laneige, Innisfree e Abib prendiamo solo il catalogo `/products.json`, che risponde; le pagine prodotto non le apriamo.
  - **`robots.txt` vieta tutto:** Purito, Some By Mi (sito in inglese), rom&nd (sito globale).
  - **Solo in coreano**: Some By Mi, Aestura, Ongredients, Esfolio, prese con il nome inglese dai rivenditori (vedi sotto). Muldream manca: non è più su YesStyle.
  - **Nessun catalogo leggibile** (niente sitemap prodotti o dati strutturati): Isntree, Goodal, Kanebo, Rohto/Hada Labo JP, Clé de Peau, Anessa, IPSA.
  - **Dominio di un'altra azienda:** Senka (senka.com è un negozio di alimentari giapponese), Espoir (moda), Ample N, Elixir, Haba, Awake, Dew, Paul & Joe, Anna Sui, Kosé (koseglobal.com è un negozio vuoto).
  - **Quasi solo trucco, capelli o corpo:** Canmake, Dasique, fwee, Unleashia, Dear Dahlia, Unove, Kundal, Diane. Anche JM Solution e Allie (0–3 prodotti utili).
  - **Marche americane o negozi multimarca:** Tatcha, Glow Recipe, Peach & Lily, Krave Beauty, Then I Met You, Soko Glam, Obagi, SeoulCeuticals.
  - **Altro:** Biodance (negozio europeo con pagine promozionali in più lingue), MUJI (non solo skincare).
- **Attenzione:**
  - Prima di aggiungere una marca, controlla che il suo `robots.txt` e i suoi termini d'uso non vietino la raccolta automatica.
  - Se una marca chiede la rimozione: toglila da `BRAND_SITES` e cancella i suoi prodotti con `fonte = 'sito_brand'`.
  - Per aggiungere un sito non Shopify basta una riga in `BRAND_SITES` con `sitemap` (e `filtroUrl` se la sitemap contiene anche pagine non di prodotto), purché le pagine prodotto abbiano JSON-LD `Product`.

## 2b. Rivenditori (`rivenditore`)

Per le marche che hanno il sito ufficiale solo in coreano, i prodotti si prendono da rivenditori internazionali che li vendono con il nome inglese. Si tengono solo i prodotti di quella marca (campo marca del rivenditore) e la colonna `fonte_url` punta alla pagina del rivenditore. Il sito ufficiale della marca resta quello originale.

| Marca | Rivenditore | Metodo |
|---|---|---|
| Aestura, Some By Mi, Ongredients, Esfolio | [YesStyle](https://www.yesstyle.com) | pagina della marca → pagine prodotto con JSON-LD (una ogni 4 s, robots.txt rispettato) |
| Altre ~85 marche coreane (elenco in `scripts/data/yesstyle-brands.json`, es. The Face Shop, VT Cosmetics, Hera, Skinfood) | [YesStyle](https://www.yesstyle.com) | come sopra; dalla pagina elenco si scartano prima di aprirle le altre marche, set/bundle e lo stesso prodotto in altri formati (mini, jumbo, renewal) |
| Some By Mi, Ongredients | [Blooming Koco](https://bloomingkoco.com) | catalogo Shopify filtrato per marca |

**Popolarità esterna.** Dalla stessa pagina elenco di YesStyle si leggono numero di recensioni e voto (colonne `recensioni_esterne`, `voto_esterno`), sommati tra i formati dello stesso prodotto. Servono solo alla pagina "Di tendenza" (`/tendenze`), che li mostra come dati del negozio, non come recensioni nostre. Per i prodotti già importati: `npx tsx scripts/import-siti-brand.ts --solo-popolarita [--brand <slug>] [--dry]` (una pagina per marca, 4 s di pausa).

Scartati: Soko Glam, W Cosmetics, Kiokii, Dodoskin, Boozyshop (verifica anti-bot Cloudflare o troppe richieste), Sukoshi (accesso rifiutato, robots.txt contrario all'uso per IA), Stylevana (nessun catalogo leggibile).

## Nomi originali delle marche

Per le marche coreane e giapponesi il testo di ricerca contiene anche il nome originale (es. 에스트라, 雪肌精, キュレル), elencati in `src/lib/catalog/native-names.ts`. Così si trovano scrivendo la marca come sulla confezione o con il testo letto dallo scanner. I nuovi import lo aggiungono da soli; per i prodotti già presenti: `npm run nomi-originali`. In coreano e giapponese la ricerca parte da 2 caratteri.

## 3. Utenti (`utente`)

Se un prodotto non si trova, l'utente lo aggiunge con la foto del fronte e del retro (`/aggiungi`). Il prodotto entra in moderazione e resta `in_attesa` finché un admin non lo approva.

## Fonti valutate e scartate

- **Agenzia del farmaco coreana (MFDS), su [data.go.kr](https://www.data.go.kr/data/15020628/openapi.do):** dati aperti, ma riguardano aziende e ingredienti. Non contengono codici a barre né foto.
- **Giappone (e-Gov, MHLW):** solo statistiche di produzione, nessun elenco di prodotti.
- **[The Beauty API](https://thebeautyapi.com):** 430.000 prodotti, ma è a pagamento (da $40 al mese; la ricerca per codice a barre parte da $60). Il campione gratuito ha licenza CC BY-NC (non commerciale) e contiene solo 14 prodotti coreani e 3 giapponesi.
- **Dataset su Kaggle e simili, copiati da Olive Young, @cosme o Sephora:** gratuiti, ma presi dai siti dei negozi senza permesso. Non adatti a un'app pubblica.

## Foto e riconoscimento dall'aspetto

Lo scanner, quando non trova il codice a barre e non legge l'etichetta, confronta la foto dell'utente con le foto del catalogo. Per ogni prodotto con foto, `npm run impronte-foto` calcola un'impronta visiva (modello aperto DINOv2 small, eseguito sul nostro server: nessun servizio esterno) e la salva in `product_image_embeddings`. La foto dell'utente non viene salvata. Dopo ogni import va rilanciato.
