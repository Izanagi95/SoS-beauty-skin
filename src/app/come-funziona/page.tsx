import type { Metadata } from "next";
import Link from "next/link";
import { Icon, type IconName } from "@/components/Icon";
import { MIN_REVIEWS_FOR_SUMMARY } from "@/lib/env";

export const metadata: Metadata = {
  title: "Come verifichiamo le recensioni",
  description: "Moderazione, scontrini, filtro anti-spam e riassunti IA: come funziona SoS Beauty Skin.",
};

const STEPS: { icon: IconName; title: string; text: React.ReactNode }[] = [
  {
    icon: "pen",
    title: "Solo recensioni scritte qui",
    text: "Pubblichiamo solo recensioni scritte dai nostri utenti registrati. Non copiamo recensioni da altri siti.",
  },
  {
    icon: "user",
    title: "Moderazione umana",
    text: "Ogni recensione viene letta da un moderatore prima della pubblicazione. Un filtro automatico segnala testi troppo brevi o generici, link e promozioni, testi copiati e account che pubblicano troppe recensioni in poco tempo. Le recensioni non vengono mai rifiutate perché negative.",
  },
  {
    icon: "receipt",
    title: "Acquisto verificato",
    text: "Chi carica lo scontrino o la conferma d'ordine ottiene il badge “Acquisto verificato” dopo il controllo di un moderatore. Lo scontrino non viene mai pubblicato. Quando un prodotto ha almeno 3 recensioni verificate, il “voto reale” in evidenza è calcolato solo su quelle.",
  },
  {
    icon: "check",
    title: "Riassunti con l'intelligenza artificiale",
    text: `Il riassunto con pro, contro e difetti emersi nel tempo viene generato da un modello di IA solo a partire da almeno ${MIN_REVIEWS_FOR_SUMMARY} recensioni approvate. Ogni punto deve essere riportato da recensioni reali, e ne mostriamo il numero. Se le recensioni non bastano, non mostriamo nessun riassunto.`,
  },
  {
    icon: "alert",
    title: "Avvisi di contraffazione",
    text: "Se più recensioni recenti parlano di prodotti falsi, confezioni diverse o sigilli rotti, mostriamo un avviso di prudenza.",
  },
  {
    icon: "ban",
    title: "Come guadagniamo",
    text: "Alcuni link ai negozi sono di affiliazione: se acquisti, il negozio ci riconosce una piccola commissione, senza costi per te. Non accettiamo recensioni a pagamento né posizionamenti sponsorizzati, e gli ordinamenti non dipendono mai dalle commissioni. Mostriamo solo negozi ufficiali e catene certificate, non marketplace aperti.",
  },
];

export default function HowItWorks() {
  return (
    <main className="mx-auto w-full max-w-2xl px-4 py-8 sm:py-12">
      <p className="eyebrow">Trasparenza</p>
      <h1 className="mt-2 text-4xl leading-tight font-medium">Come verifichiamo le recensioni</h1>
      <p className="mt-3 text-muted">
        Sei regole semplici, perché ogni voto che leggi qui venga da una persona che ha usato davvero il prodotto.
      </p>

      <ol className="mt-10 space-y-3">
        {STEPS.map((s, i) => (
          <li key={s.title} className="card flex gap-4 p-5">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-accent-soft text-accent">
              <Icon name={s.icon} className="h-5 w-5" />
            </span>
            <div>
              <h2 className="text-lg font-medium">
                <span className="text-muted">{i + 1}.</span> {s.title}
              </h2>
              <p className="mt-1 text-sm leading-relaxed text-muted">{s.text}</p>
            </div>
          </li>
        ))}
      </ol>

      <div className="mt-10 flex flex-wrap gap-2">
        <Link href="/cerca" className="btn-primary">
          Cerca un prodotto
        </Link>
        <Link href="/scansiona" className="btn-secondary">
          <Icon name="scan" /> Scansiona
        </Link>
      </div>
    </main>
  );
}
