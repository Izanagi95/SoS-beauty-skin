import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center px-4 py-16 text-center">
      <h1 className="text-2xl font-semibold">Pagina non trovata</h1>
      <p className="mt-2 text-sm text-muted">Il prodotto potrebbe non essere ancora nel catalogo.</p>
      <div className="mt-6 flex gap-2">
        <Link href="/cerca" className="btn-primary">
          Cerca un prodotto
        </Link>
        <Link href="/aggiungi" className="btn-secondary">
          Aggiungilo
        </Link>
      </div>
    </main>
  );
}
