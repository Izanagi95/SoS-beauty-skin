import { Bar, CardList, Chips, SkeletonPage } from "@/components/Skeleton";

/** Home: titolo grande, ricerca, punti di forza, tipi di pelle e prodotti di tendenza. */
export default function Loading() {
  return (
    <SkeletonPage>
      <Bar className="h-6 w-44 rounded-full" />
      <Bar className="mt-5 h-10 w-11/12" />
      <Bar className="mt-2 h-10 w-2/3" />
      <Bar className="mt-5 h-4 w-5/6" />
      <Bar className="mt-6 h-14 w-full rounded-2xl" />
      <Bar className="mt-3 h-12 w-full rounded-2xl" />
      <Chips className="mt-10" />
      <Bar className="mt-10 h-7 w-40" />
      <CardList n={4} />
    </SkeletonPage>
  );
}