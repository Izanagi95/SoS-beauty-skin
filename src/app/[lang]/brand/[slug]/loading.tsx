import { Bar, CardList, SkeletonPage } from "@/components/Skeleton";

/** Pagina della marca: nome, paese e sito, poi i suoi prodotti. */
export default function Loading() {
  return (
    <SkeletonPage>
      <Bar className="h-10 w-1/2" />
      <Bar className="mt-3 h-4 w-40" />
      <CardList n={8} />
    </SkeletonPage>
  );
}