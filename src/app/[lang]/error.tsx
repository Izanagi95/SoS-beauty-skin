"use client";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center px-4 py-16 text-center">
      <h1 className="text-2xl font-semibold">Qualcosa è andato storto</h1>
      <p className="mt-2 text-sm text-muted">Riprova tra qualche istante.</p>
      <button onClick={reset} className="btn-primary mt-6">
        Riprova
      </button>
    </main>
  );
}
