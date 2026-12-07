import { Bar, SkeletonPage } from "@/components/Skeleton";

/** Scanner: titolo, riquadro della fotocamera e inserimento a mano del codice. */
export default function Loading() {
  return (
    <SkeletonPage wide={false}>
      <Bar className="h-9 w-56" />
      <Bar className="mt-3 h-4 w-5/6" />
      <Bar className="mt-6 aspect-[3/4] w-full rounded-3xl sm:aspect-video" />
      <div className="mt-4 flex gap-2">
        <Bar className="h-12 flex-1 rounded-xl" />
        <Bar className="h-12 w-24 rounded-xl" />
      </div>
    </SkeletonPage>
  );
}