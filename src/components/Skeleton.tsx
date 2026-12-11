import { getI18n } from "@/lib/i18n/server";

/** Pezzi per gli scheletri di caricamento: stessa forma delle pagine vere, così niente salta quando arrivano i dati. */

export function Bar({ className = "" }: { className?: string }) {
  return <div className={`animate-pulse rounded-lg bg-border/60 ${className}`} />;
}

/** Come ProductCard: foto a sinistra, marca, nome su due righe, voto e prezzo in basso. */
export function CardSkeleton() {
  return (
    <div className="card flex h-36 gap-4 p-3">
      <Bar className="h-full w-24 shrink-0 rounded-xl" />
      <div className="flex flex-1 flex-col py-1">
        <Bar className="h-3 w-1/3" />
        <Bar className="mt-2 h-4 w-5/6" />
        <Bar className="mt-1.5 h-4 w-1/2" />
        <div className="mt-auto flex justify-between">
          <Bar className="h-3.5 w-1/3" />
          <Bar className="h-3.5 w-16" />
        </div>
      </div>
    </div>
  );
}

export function CardList({ n = 6, grid = true }: { n?: number; grid?: boolean }) {
  return (
    <div className={`mt-6 grid gap-3 ${grid ? "sm:grid-cols-2" : ""}`}>
      {Array.from({ length: n }, (_, i) => (
        <CardSkeleton key={i} />
      ))}
    </div>
  );
}

export function Chips({ n = 5, className = "mt-4" }: { n?: number; className?: string }) {
  return (
    <div className={`flex gap-2 overflow-hidden ${className}`}>
      {Array.from({ length: n }, (_, i) => (
        <Bar key={i} className="h-9 w-28 shrink-0 rounded-full" />
      ))}
    </div>
  );
}

/** Contenitore comune: annuncia il caricamento agli screen reader. */
export async function SkeletonPage({ children, wide = true }: { children: React.ReactNode; wide?: boolean }) {
  const { t } = await getI18n();
  return (
    <main
      className={`mx-auto w-full ${wide ? "max-w-5xl" : "max-w-3xl"} px-4 py-6 sm:py-10`}
      aria-busy="true"
      aria-label={t("Caricamento", "Loading")}
    >
      {children}
    </main>
  );
}
