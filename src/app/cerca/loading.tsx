import { Bar, CardList, Chips, SkeletonPage } from "@/components/Skeleton";

/** Ricerca: titolo, casella di ricerca, filtri per pelle e schede risultato. */
export default function Loading() {
  return (
    <SkeletonPage>
      <Bar className="h-9 w-2/3" />
      <Bar className="mt-4 h-14 w-full rounded-2xl" />
      <Chips />
      <Bar className="mt-4 h-5 w-52" />
      <Bar className="mt-6 h-4 w-24" />
      <CardList n={8} />
    </SkeletonPage>
  );
}