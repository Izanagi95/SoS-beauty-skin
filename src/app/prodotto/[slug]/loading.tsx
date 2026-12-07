import { Bar, SkeletonPage } from "@/components/Skeleton";

/** Scheda prodotto: foto grande, marca, nome, etichette, voto, pulsanti, recensioni. */
export default function Loading() {
  return (
    <SkeletonPage wide={false}>
      <Bar className="aspect-square w-full rounded-3xl sm:aspect-[4/3]" />
      <Bar className="mt-6 h-3.5 w-24" />
      <Bar className="mt-3 h-9 w-11/12" />
      <Bar className="mt-2 h-9 w-2/3" />
      <div className="mt-4 flex gap-1.5">
        <Bar className="h-7 w-20 rounded-full" />
        <Bar className="h-7 w-28 rounded-full" />
      </div>
      <Bar className="mt-4 h-24 w-full rounded-2xl" />
      <div className="mt-4 flex gap-2">
        <Bar className="h-12 flex-1 rounded-xl" />
        <Bar className="h-12 w-24 rounded-xl" />
        <Bar className="h-12 w-24 rounded-xl" />
      </div>
      <Bar className="mt-10 h-8 w-48" />
      <Bar className="mt-4 h-40 w-full rounded-2xl" />
    </SkeletonPage>
  );
}