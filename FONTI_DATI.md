# Fonti dei dati prodotto

Da dove vengono i prodotti del catalogo, con quale licenza e come si aggiornano.
La colonna `products.fonte` dice da quale fonte arriva ogni prodotto. `products.fonte_url` è la pagina di origine, valorizzata per i prodotti presi dai siti delle marche.

| `fonte` | Fonte | Codice a barre | Licenza / condizioni | Comando |
|---|---|---|---|---|
| `obf` | [Open Beauty Facts](https://world.openbeautyfacts.org) | sì | [ODbL](https://opendatacommons.org/licenses/odbl/1-0/) (dati) e CC BY-SA (foto): citare la fonte, condividere allo stesso modo | `npm run import:obf` |
| `sito_brand` | Negozi online ufficiali delle marche (Shopify, `/products.json`) | no | Dati e foto restano delle marche: li mostriamo citando la fonte con link alla pagina originale | `npm run import:siti-brand` |
| `utente` | Prodotti aggiunti dagli utenti (2 foto, moderati) | sì | Contenuto degli utenti, secondo i termini del sito | — |

## 1. Open Beauty Facts (`obf`)

Database collaborativo e aperto di cosmetici di tutto il mondo.

- **Import completo:** scarica l'export CSV `en.openbeautyfacts.org.products.csv.gz` in `data/` (cartella non versionata) e lancia `npm run import:obf -- --file data/en.openbeautyfacts.org.products.csv.gz`.
- **Ricerca in tempo reale:** se un codice scansionato non è nel database, l'app lo cerca subito sull'API di OBF (`src/lib/catalog/lookup.ts`).
- **Normalizzazione:** `src/lib/catalog/obf.ts`. Tiene solo la skincare, toglie le emoji dai nomi, deduce categoria, tipi di pelle e "senza profumo".
- **Limite:** i prodotti sono quasi tutti occidentali. Nel CSV ci sono solo circa 57 prodotti venduti in Corea e 76 in Giappone su 81.655.

## 2. Siti ufficiali delle marche (`sito_brand`)

Servono a coprire la K-beauty e la J-beauty, che mancano su OBF.
Molte marche coreane hanno un negozio Shopify, e Shopify pubblica il catalogo in formato JSON su `https://<dominio>/products.json`. Il `robots.txt` di questi negozi non blocca quel percorso.

- **Marche e domini:** sono elencati in `BRAND_SITES` in `scripts/import-siti-brand.ts`. Ogni marca ha anche il paese di origine (`brands.paese`: `KR` o `JP`). Oggi sono:

  | Marca | Sito Shopify | Paese | Prodotti importati* |
  |---|---|---|---|
  | COSRX | [www.cosrx.com](https://www.cosrx.com) | KR | 88 |
  | Beauty of Joseon | [beautyofjoseon.com](https://beautyofjoseon.com) | KR | 17 |
  | Anua | [anua.global](https://anua.global) | KR | 56 |
  | SKIN1004 | [skin1004.com](https://skin1004.com) | KR | 57 |
  | Torriden | [torriden.us](https://torriden.us) | KR | 47 |
  | iUNIK | [iunik.com](https://iunik.com) | KR | 34 |
  | Mixsoon | [mixsoon.us](https://mixsoon.us) | KR | 89 |
  | Haruharu Wonder | [haruharuwonder.com](https://haruharuwonder.com) | KR | 27 |
  | AXIS-Y | [axis-y.com](https://axis-y.com) | KR | 29 |
  | Medicube | [medicube.us](https://medicube.us) | KR | 90 |
  | TIRTIR | [tirtir.us](https://tirtir.us) | KR | 48 |
  | Round Lab | [roundlab.com](https://roundlab.com) | KR | 75 |
  | Manyo | [manyo.us](https://manyo.us) | KR | 24 |
  | d'Alba | [dalba.com](https://dalba.com) | KR | 26 |
  | Dear, Klairs | [klairs.com](https://klairs.com) | KR | 63 |
  | Missha | [misshaus.com](https://misshaus.com) | KR | 69 |
  | Neogen | [neogenlab.us](https://neogenlab.us) | KR | 100 |
  | heimish | [heimish.us](https://heimish.us) | KR | 35 |
  | Medi-Peel | [medipeel.us](https://medipeel.us) | KR | 18 |
  | celimax | [celimax.us](https://celimax.us) | KR | 30 |
  | Thank You Farmer | [thankyoufarmer.us](https://thankyoufarmer.us) | KR | 28 |
  | Jumiso | [jumiso.us](https://jumiso.us) | KR | 19 |
  | Tocobo | [tocobo.us](https://tocobo.us) | KR | 15 |
  | Mediheal | [mediheal.com](https://mediheal.com) | KR | 70 |
  | numbuzin | [numbuzinus.com](https://numbuzinus.com) | KR | 32 |
  | DHC | [www.dhccare.com](https://www.dhccare.com) | JP | 70 |
  | Hada Labo Tokyo | [hadalabotokyo.com](https://hadalabotokyo.com) | JP | 12 |
  | SK-II | [sk-ii.com](https://sk-ii.com) | JP | 17 |
  | FANCL | [fancl.com](https://fancl.com) | JP | 22 |

  \*\* Conteggio del 3 dicembre 2026, dopo i filtri: 1307 prodotti da 29 marche (25 coreane, 4 giapponesi). Cambia a ogni import, perché i cataloghi delle marche cambiano.
- **Normalizzazione:** `src/lib/catalog/shopify.ts`.
  - Scarta set, duo, kit, omaggi, campioncini, accessori, merchandising e trucco.
  - Pulisce i titoli dalle promozioni (`[BOGO]`, `TOP 4 |`, `(+ Free Gift)`), dalle emoji, dai formati (`50ml`, `3.38 fl.oz.`), dalle tonalità (`No. 17`) e dai suffissi regionali (`- EU`).
  - Unisce i doppioni: stessa marca e stesso nome pulito danno lo stesso slug.
  - Usa la prima foto (CDN Shopify, ridimensionata a 600 px).
  - Prende gli ingredienti solo se la descrizione contiene una vera lista INCI, cosa che succede di rado.
- **Cosa manca:** i negozi **non pubblicano il codice a barre**. Per questo questi prodotti si trovano con la ricerca, ma la prima scansione non li riconosce. Quando un utente scansiona un codice sconosciuto, l'app propone i prodotti già in catalogo, e l'utente può collegarlo con "È questo?". Da quel momento il codice è riconosciuto per tutti.
- **Aggiornamento:** `npm run import:siti-brand` (opzioni `--brand <slug>` e `--dry`). È idempotente: aggiorna per slug. Fa pause tra le richieste e aspetta se il negozio risponde 429.
- **Siti provati e scartati:** Biodance (negozio europeo con pagine promozionali in più lingue), Tatcha e SeoulCeuticals (marche americane), MUJI (non solo skincare). Non usano Shopify, o non espongono il catalogo: Isntree, Purito, Goodal, Abib, Pyunkang Yul, Some By Mi, Laneige, Innisfree, Sulwhasoo, Hince, rom&nd e quasi tutte le giapponesi (Shiseido, Kosé, Kanebo, Rohto/Hada Labo JP, Kao/Bioré, Curél, Canmake, Decorté, Albion).
- **Attenzione:**
  - Prima di aggiungere una marca, controlla che il suo `robots.txt` e i suoi termini d'uso non vietino la raccolta automatica.
  - Se una marca chiede la rimozione: toglila da `BRAND_SITES` e cancella i suoi prodotti con `fonte = 'sito_brand'`.
  - Le marche giapponesi raramente usano Shopify: molte (Shiseido, Kosé, Rohto, Kao…) non sono raggiungibili in questo modo.

## 3. Utenti (`utente`)

Se un prodotto non si trova, l'utente lo aggiunge con la foto del fronte e del retro (`/aggiungi`). Il prodotto entra in moderazione e resta `in_attesa` finché un admin non lo approva.

## Fonti valutate e scartate

- **Agenzia del farmaco coreana (MFDS), su [data.go.kr](https://www.data.go.kr/data/15020628/openapi.do):** dati aperti, ma riguardano aziende e ingredienti. Non contengono codici a barre né foto.
- **Giappone (e-Gov, MHLW):** solo statistiche di produzione, nessun elenco di prodotti.
- **[The Beauty API](https://thebeautyapi.com):** 430.000 prodotti, ma è a pagamento (da $40 al mese; la ricerca per codice a barre parte da $60). Il campione gratuito ha licenza CC BY-NC (non commerciale) e contiene solo 14 prodotti coreani e 3 giapponesi.
- **Dataset su Kaggle e simili, copiati da Olive Young, @cosme o Sephora:** gratuiti, ma presi dai siti dei negozi senza permesso. Non adatti a un'app pubblica.
