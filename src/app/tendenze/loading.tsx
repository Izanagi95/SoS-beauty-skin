import { Bar, CardList, Chips, SkeletonPage } from "@/components/Skeleton";

/** Di tendenza: titolo, nota, filtri per categoria e pelle, classifica. */
export default function Loading() {
  return (
    <SkeletonPage>
      <Bar className="h-9 w-48" />
      <Bar className="mt-3 h-4 w-5/6" />
      <Bar className="mt-1.5 h-4 w-2/3" />
      <Chips n={6} className="mt-6" />
      <Chips />
      <CardList n={8} />
    </SkeletonPage>
  );
}