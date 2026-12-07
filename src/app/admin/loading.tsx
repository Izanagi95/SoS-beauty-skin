import { Bar, SkeletonPage } from "@/components/Skeleton";

/** Moderazione: titolo, contatori e code da verificare. */
export default function Loading() {
  return (
    <SkeletonPage>
      <Bar className="h-9 w-56" />
      <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <Bar key={i} className="h-20 rounded-2xl" />
        ))}
      </div>
      {Array.from({ length: 3 }, (_, i) => (
        <Bar key={i} className="mt-4 h-32 w-full rounded-2xl" />
      ))}
    </SkeletonPage>
  );
}