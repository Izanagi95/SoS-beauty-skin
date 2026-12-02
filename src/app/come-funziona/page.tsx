import type { Metadata } from "next";
import { MIN_REVIEWS_FOR_SUMMARY } from "@/lib/env";

export const metadata: Metadata = {
  title: "Come verifichiamo le recensioni",
  description: "Moderazione, scontrini, filtro anti-spam e riassunti IA: come funziona Recensioni Reali.",
};

export default function HowItWorks() {
  return (
    <main className="mx-auto w-full max-w-2xl px-4 py-8 leading-relaxed">
      <h1 className="text-2xl font-semibold">Come verifichiamo le recensioni</h1>

      <h2 className="mt-6 font-semibold">1. Solo recensioni scritte qui</h2>
      <p className="mt-1 text-sm">
        Pubblichiamo solo recensioni scritte dai nostri utenti registrati. Non copiamo recensioni da altri siti.
      </p>

      <h2 className="mt-6 font-semibold">2. Moderazione umana</h2>
      <p className="mt-1 text-sm">
        Ogni recensione viene letta da un moderatore prima della pubblicazione. Un filtro automatico segnala
        testi troppo brevi o generici, link e promozioni, testi copiati e account che pubblicano troppe
        recensioni in poco tempo. Le recensioni non vengono mai rifiutate perché negative.
      </p>

      <h2 className="mt-6 font-semibold">3. Acquisto verificato</h2>
      <p className="mt-1 text-sm">
        Chi carica lo scontrino o la conferma d&apos;ordine ottiene il badge “Acquisto verificato” dopo il
        controllo di un moderatore. Lo scontrino non viene mai pubblicato. Quando un prodotto ha almeno 3
        recensioni verificate, il “voto reale” mostrato in evidenza è calcolato solo su quelle.
      </p>

      <h2 className="mt-6 font-semibold">4. Riassunti con l&apos;intelligenza artificiale</h2>
      <p className="mt-1 text-sm">
        Il riassunto con pro, contro e difetti emersi nel tempo viene generato da un modello di IA solo a
        partire da almeno {MIN_REVIEWS_FOR_SUMMARY} recensioni approvate. Ogni punto deve essere riportato da
        recensioni reali (ne mostriamo il numero). Se le recensioni non bastano, non mostriamo nessun riassunto.
      </p>

      <h2 className="mt-6 font-semibold">5. Avvisi di contraffazione</h2>
      <p className="mt-1 text-sm">
        Se più recensioni recenti parlano di prodotti falsi, confezioni diverse o sigilli rotti, mostriamo un
        avviso di prudenza.
      </p>

      <h2 className="mt-6 font-semibold">6. Come guadagniamo</h2>
      <p className="mt-1 text-sm">
        Alcuni link ai negozi sono di affiliazione: se acquisti, il negozio ci riconosce una piccola
        commissione, senza costi per te. Non accettiamo recensioni a pagamento né posizionamenti sponsorizzati,
        e gli ordinamenti non dipendono mai dalle commissioni. Mostriamo solo negozi ufficiali e catene
        certificate, non marketplace aperti.
      </p>
    </main>
  );
}
