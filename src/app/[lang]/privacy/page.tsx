import type { Metadata } from "next";
import { env } from "@/lib/env";
import type { T } from "@/lib/i18n/locales";
import { getI18n } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return {
    title: t("Privacy e cookie", "Privacy and cookies"),
    description: t(
      "Quali dati raccoglie SoS Beauty Skin, perché, per quanto tempo e come esercitare i tuoi diritti.",
      "What data SoS Beauty Skin collects, why, for how long and how to exercise your rights.",
    ),
  };
}

/** Ultimo aggiornamento del testo: cambiarlo a ogni modifica sostanziale */
const AGGIORNATA = "2026-12-17";

const sections = (t: T, titolare: string, contatto: string): { title: string; body: string[] }[] => [
  {
    title: t("Chi tratta i dati", "Who handles your data"),
    body: [
      t(
        `Titolare del trattamento: ${titolare}. Per qualsiasi domanda sulla privacy scrivi a ${contatto}.`,
        `Data controller: ${titolare}. For any privacy question write to ${contatto}.`,
      ),
    ],
  },
  {
    title: t("Quali dati raccogliamo", "What data we collect"),
    body: [
      t(
        "Account: indirizzo email (per l'accesso con link), nome visualizzato e, se lo scegli, il tuo tipo di pelle.",
        "Account: email address (for link sign-in), display name and, if you choose, your skin type.",
      ),
      t(
        "Contenuti: recensioni, voti, foto dei prodotti e prodotti salvati. Le recensioni approvate sono pubbliche con il tuo nome visualizzato, mai con la tua email.",
        "Content: reviews, ratings, product photos and saved products. Approved reviews are public with your display name, never your email.",
      ),
      t(
        "Scontrini e conferme d'ordine: solo se li carichi per ottenere il badge “Acquisto verificato”. Li vede solo un moderatore, non vengono mai pubblicati e li cancelliamo dopo la verifica (al più tardi dopo 90 giorni se non verificati).",
        "Receipts and order confirmations: only if you upload them to get the “Verified purchase” badge. Only a moderator sees them, they are never published and we delete them after checking (at the latest after 90 days if unchecked).",
      ),
      t(
        "Clic verso i negozi: contiamo quante volte un prodotto viene aperto su un negozio, senza collegarlo a te.",
        "Clicks to shops: we count how often a product is opened in a shop, without linking it to you.",
      ),
      t(
        "Statistiche di visita: usiamo Plausible, che non usa cookie e non raccoglie dati personali.",
        "Visit statistics: we use Plausible, which uses no cookies and collects no personal data.",
      ),
    ],
  },
  {
    title: t("Perché li usiamo", "Why we use it"),
    body: [
      t(
        "Per farti accedere, pubblicare e moderare le recensioni, verificare gli acquisti e mostrarti prodotti adatti alla tua pelle (esecuzione del servizio che chiedi). Per proteggere il sito da spam e abusi (legittimo interesse). Non vendiamo i tuoi dati e non li usiamo per pubblicità.",
        "To let you sign in, publish and moderate reviews, verify purchases and show products that suit your skin (performance of the service you ask for). To protect the site from spam and abuse (legitimate interest). We don't sell your data or use it for advertising.",
      ),
    ],
  },
  {
    title: t("Servizi esterni", "Third-party services"),
    body: [
      t(
        "Supabase (database, accesso e archivio file). Google Gemini (traduzione delle recensioni, riassunti e riconoscimento dei prodotti dalle foto: riceve il testo o la foto, non la tua email). Plausible (statistiche anonime). Ognuno tratta i dati solo per conto nostro.",
        "Supabase (database, sign-in and file storage). Google Gemini (review translation, summaries and recognising products from photos: it receives the text or photo, not your email). Plausible (anonymous statistics). Each processes data only on our behalf.",
      ),
    ],
  },
  {
    title: t("Link ai negozi e affiliazione", "Shop links and affiliation"),
    body: [
      t(
        "Alcuni link ai negozi sono di affiliazione. Quando clicchi, passi dalla rete di affiliazione (es. Awin, CJ) e poi al negozio: sono loro a usare i propri cookie per riconoscere l'acquisto, secondo le loro informative. Sul nostro sito non mettiamo cookie di affiliazione o pubblicità.",
        "Some shop links are affiliate links. When you click, you go through the affiliate network (e.g. Awin, CJ) and then to the shop: they use their own cookies to recognise the purchase, under their own policies. We don't set affiliate or advertising cookies on our site.",
      ),
    ],
  },
  {
    title: t("Cookie", "Cookies"),
    body: [
      t(
        "Usiamo solo cookie tecnici, necessari al funzionamento e per questo senza banner di consenso: la sessione di accesso (Supabase) e la lingua scelta (lang). Nessun cookie di profilazione o di terze parti.",
        "We only use technical cookies, needed for the site to work and therefore with no consent banner: your sign-in session (Supabase) and your chosen language (lang). No profiling or third-party cookies.",
      ),
    ],
  },
  {
    title: t("Per quanto tempo", "How long we keep it"),
    body: [
      t(
        "Teniamo i dati dell'account finché lo usi. Se elimini l'account cancelliamo profilo, recensioni e scontrini; i prodotti che hai aggiunto al catalogo restano, senza il tuo nome. Gli scontrini restano al massimo 90 giorni anche senza verifica.",
        "We keep account data while you use it. If you delete your account we erase your profile, reviews and receipts; products you added to the catalogue stay, without your name. Receipts are kept for at most 90 days even if unchecked.",
      ),
    ],
  },
  {
    title: t("I tuoi diritti", "Your rights"),
    body: [
      t(
        "Puoi scaricare tutti i tuoi dati ed eliminare l'account in qualsiasi momento dal tuo profilo. Puoi anche chiedere accesso, rettifica, limitazione o opposizione scrivendo al contatto qui sopra, e fare reclamo al Garante per la protezione dei dati personali (garanteprivacy.it).",
        "You can download all your data and delete your account at any time from your profile. You can also ask for access, correction, restriction or objection by writing to the contact above, and complain to the Italian Data Protection Authority (garanteprivacy.it).",
      ),
    ],
  },
];

export default async function Privacy() {
  const { t, locale } = await getI18n();
  const daCompletare = t("[da completare]", "[to be completed]");
  const titolare = env.legalName || daCompletare;
  const contatto = env.contactEmail || daCompletare;
  return (
    <main className="mx-auto w-full max-w-2xl px-4 py-8 sm:py-12">
      <p className="eyebrow">{t("Trasparenza", "Transparency")}</p>
      <h1 className="mt-2 text-4xl leading-tight font-medium">{t("Privacy e cookie", "Privacy and cookies")}</h1>
      <p className="mt-3 text-sm text-muted">
        {t("Ultimo aggiornamento:", "Last updated:")}{" "}
        {new Date(AGGIORNATA).toLocaleDateString(locale, { day: "numeric", month: "long", year: "numeric" })}
      </p>
      <div className="mt-8 space-y-6">
        {sections(t, titolare, contatto).map((s) => (
          <section key={s.title}>
            <h2 className="text-xl font-medium">{s.title}</h2>
            {s.body.map((b) => (
              <p key={b} className="mt-2 text-sm leading-relaxed text-muted">
                {b}
              </p>
            ))}
          </section>
        ))}
      </div>
    </main>
  );
}
