export default function Loading() {
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-6" aria-busy="true" aria-label="Caricamento">
      <div className="h-8 w-2/3 animate-pulse rounded-lg bg-border/60" />
      <div className="mt-4 h-4 w-1/2 animate-pulse rounded bg-border/60" />
      <div className="mt-8 grid gap-3 sm:grid-cols-2">
        {Array.from({ length: 4 }, (_, i) => (
          <div key={i} className="h-24 animate-pulse rounded-2xl bg-border/50" />
        ))}
      </div>
    </main>
  );
}
