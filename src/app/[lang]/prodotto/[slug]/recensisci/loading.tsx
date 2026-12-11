import { Bar, SkeletonPage } from "@/components/Skeleton";

/** Modulo recensione: prodotto, stelle, testo, pro e contro, scontrino. */
export default function Loading() {
  return (
    <SkeletonPage wide={false}>
      <div className="flex items-center gap-3">
        <Bar className="h-16 w-16 rounded-xl" />
        <div className="flex-1">
          <Bar className="h-3 w-24" />
          <Bar className="mt-2 h-5 w-2/3" />
        </div>
      </div>
      <Bar className="mt-8 h-8 w-56" />
      <Bar className="mt-6 h-10 w-48" />
      <Bar className="mt-6 h-32 w-full rounded-xl" />
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <Bar className="h-20 rounded-xl" />
        <Bar className="h-20 rounded-xl" />
      </div>
      <Bar className="mt-6 h-24 w-full rounded-2xl" />
      <Bar className="mt-6 h-12 w-full rounded-xl" />
    </SkeletonPage>
  );
}