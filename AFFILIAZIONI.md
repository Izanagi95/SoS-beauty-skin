# Programmi di affiliazione

Da fare **dopo aver comprato il dominio**: le reti approvano solo siti online, con dominio proprio, pagina privacy/cookie e un po' di contenuti (meglio con qualche recensione vera).

Servono a due cose:
1. **Guadagnare** dai clic sui pulsanti "Compra" (link di affiliazione).
2. **Completare le schede**: i feed prodotti danno descrizioni, ingredienti, foto e prezzi senza leggere i siti (che spesso ci bloccano).

Commissioni ricercate a dicembre 2026, in parte da siti di terzi: verificarle nella piattaforma prima di decidere.

## Priorità

1. **Awin**: una sola iscrizione, copre la maggior parte dei negozi utili.
2. **CJ Affiliate**: per Notino.
3. Gli altri più avanti.

## Negozi su Awin

| Negozio | Commissione indicata | Note |
|---|---|---|
| YesStyle | fino al 10% | Programma Awin per l'Italia; da qui vengono ~1.700 nostri prodotti |
| Lookfantastic IT | 7% nuovi clienti, 3% clienti già esistenti | 660+ marche |
| Cult Beauty | 6–15% (fonti diverse) | Programma UK |
| Douglas | ~6% | Awin è la rete principale in Europa; Italia da confermare |
| Kiko IT | % sugli ordini | |
| Neve Cosmetics IT | 13% | |
| MiiN Cosmetics IT | 7,5% nuovi, 5,5% clienti già esistenti | K-beauty, 35+ marche |
| Afrodite Profumeria IT | 7–9% | |
| eCharme IT | ~8,5% | |
| Freshly Cosmetics IT | 9% nuovi, 2% clienti già esistenti | |

## Altre reti

| Negozio | Rete | Commissione indicata |
|---|---|---|
| Notino | CJ Affiliate | fino al 12% |
| Stylevana | ShareASale | ~15% |
| Sephora | Rakuten (alcuni paesi) / Awin (Francia) | Italia da verificare |
| Amazon.it | Amazon Associates | bassa sulla bellezza |

## Come iscriversi ad Awin

1. awin.com → **Publisher** → Join. Servono dati personali o aziendali, codice fiscale o P.IVA, IBAN, URL del sito. Di solito chiedono un piccolo deposito di verifica, restituito con il primo pagamento.
2. Tipo di sito: "content / review site"; settore "Health & Beauty".
3. Attendere l'approvazione dell'account (controllano il sito).
4. Sezione **Advertisers**: cercare i negozi sopra e cliccare **Join programme** su ognuno. Ognuno approva per conto suo.
5. Controllare quali sono davvero disponibili per l'Italia.

Per i guadagni regolari sentire un commercialista (P.IVA / ritenute).

## Cosa è già pronto nel sito

- **Link di affiliazione automatici**: ogni clic su "Vedi prodotto" / prezzo passa da `/vai/...`, che avvolge il link nel deep link Awin o CJ del negozio appena le chiavi sono nel `.env`. Negozi e ID in `src/lib/affiliate/stores.ts`.
- **Import cataloghi Awin**: `npm run import:awin` (prima con `-- --dry`). Abbina per EAN o marca + nome identici, salva link e prezzi, completa descrizioni e foto mancanti. Non crea prodotti nuovi.
- **Pagina Privacy e cookie** (`/privacy`, link nel footer) e **avviso affiliazione** nel footer, in "Come funziona" e sotto i pulsanti dei negozi.

## Checklist per il lancio

Da fare tu:
1. Comprare il dominio e mandarmelo: lo collego al sito e aggiorno `NEXT_PUBLIC_SITE_URL`.
2. Decidere come incassare (privato con prestazione occasionale o P.IVA): sentire il commercialista.
3. Scrivere 20–30 recensioni vere sui prodotti più noti.
4. Nel `.env` di produzione: `LEGAL_NAME` (titolare: nome e cognome o ragione sociale) e `CONTACT_EMAIL` (email per la privacy). Senza, la pagina privacy mostra "[da completare]".
5. Rileggere la pagina `/privacy` (meglio se la vede un professionista).
6. Iscriversi ad Awin (vedi sopra), poi chiedere l'adesione ai singoli negozi.
7. Iscriversi a CJ Affiliate e chiedere l'adesione a Notino.

Quando arrivano le approvazioni, mandarmi (o mettere nel `.env`, mai su GitHub):
- **Awin**: Publisher ID → `AWIN_PUBLISHER_ID`; chiave API dei feed (Toolbox → Create-a-Feed) → `AWIN_FEED_KEY`; ID dei feed dei negozi approvati → `AWIN_FEED_IDS`; merchant ID di ogni negozio approvato (da scrivere in `stores.ts`).
- **CJ**: Publisher ID (PID) → `CJ_PUBLISHER_ID`; ID del link creato per Notino (da scrivere in `stores.ts`).

Poi io: confermo gli ID dei negozi (YesStyle 25699 e Lookfantastic 9496 sono da verificare nella piattaforma), aggiungo i negozi nuovi alla whitelist, lancio l'import dei cataloghi, traduco le descrizioni nuove e controllo che i clic arrivino nella dashboard Awin.

## Fonti

- [Awin – Lookfantastic IT](https://ui.awin.com/merchant-profile/9496)
- [YesStyle – programma affiliazione](https://www.yesstyle.com/en/affiliate-program.html)
- [UpPromote – YesStyle](https://uppromote.com/affiliate-directory/yesstyle)
- [UpPromote – Douglas](https://uppromote.com/affiliate-directory/douglas/)
- [Post Affiliate Pro – Cult Beauty](https://www.postaffiliatepro.com/affiliate-program-directory/cult-beauty-affiliate-program/)
- [Post Affiliate Pro – Stylevana](https://www.postaffiliatepro.com/affiliate-program-directory/stylevana-affiliate-program/)
- [Freudix – programmi affiliazione beauty](https://freudix.studio/programmes-affiliation/categorie/beaute)
- [Commission Academy – fragrance affiliate programs](https://commission.academy/blog/best-fragrance-affiliate-programs/)
