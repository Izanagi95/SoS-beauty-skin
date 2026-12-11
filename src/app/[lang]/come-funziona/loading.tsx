import { Bar, SkeletonPage } from "@/components/Skeleton";

/** Pagina di testo: titolo e paragrafi. */
export default function Loading() {
  return (
    <SkeletonPage wide={false}>
      <Bar className="h-10 w-3/4" />
      {Array.from({ length: 4 }, (_, i) => (
        <div key={i} className="card mt-4 p-5">
          <Bar className="h-5 w-1/2" />
          <Bar className="mt-3 h-4 w-full" />
          <Bar className="mt-1.5 h-4 w-5/6" />
        </div>
      ))}
    </SkeletonPage>
  );
}