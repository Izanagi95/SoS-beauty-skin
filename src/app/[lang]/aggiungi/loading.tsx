import { Bar, SkeletonPage } from "@/components/Skeleton";

/** Aggiungi un prodotto: titolo, due foto (fronte e retro) e campi. */
export default function Loading() {
  return (
    <SkeletonPage wide={false}>
      <Bar className="h-9 w-64" />
      <Bar className="mt-3 h-4 w-5/6" />
      <div className="mt-6 grid grid-cols-2 gap-3">
        <Bar className="aspect-square rounded-2xl" />
        <Bar className="aspect-square rounded-2xl" />
      </div>
      {Array.from({ length: 3 }, (_, i) => (
        <Bar key={i} className="mt-4 h-12 w-full rounded-xl" />
      ))}
    </SkeletonPage>
  );
}