import { Bar, Chips, SkeletonPage } from "@/components/Skeleton";

/** Profilo: avatar e nome, numeri, badge, pelle, preferiti e recensioni. */
export default function Loading() {
  return (
    <SkeletonPage wide={false}>
      <div className="flex items-center gap-4">
        <Bar className="h-14 w-14 rounded-full" />
        <div className="flex-1">
          <Bar className="h-7 w-40" />
          <Bar className="mt-2 h-4 w-52" />
        </div>
        <Bar className="h-10 w-16 rounded-xl" />
      </div>
      <div className="mt-8 grid grid-cols-3 gap-3">
        {Array.from({ length: 3 }, (_, i) => (
          <Bar key={i} className="h-20 rounded-2xl" />
        ))}
      </div>
      <Bar className="mt-3 h-28 w-full rounded-2xl" />
      <div className="card mt-3 p-5">
        <Bar className="h-5 w-28" />
        <Chips n={4} className="mt-3" />
      </div>
      <Bar className="mt-10 h-8 w-48" />
      <div className="mt-4 grid gap-2 sm:grid-cols-2">
        {Array.from({ length: 4 }, (_, i) => (
          <Bar key={i} className="h-20 rounded-2xl" />
        ))}
      </div>
    </SkeletonPage>
  );
}