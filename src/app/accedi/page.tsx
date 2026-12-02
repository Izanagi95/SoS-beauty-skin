import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { signInWithGoogle } from "@/lib/auth/actions";
import { getCurrentUser } from "@/lib/auth/session";
import { env, features } from "@/lib/env";
import { safeRedirectPath } from "@/lib/security";
import { LoginForm } from "./LoginForm";

export const metadata: Metadata = { title: "Accedi", robots: { index: false } };

export default async function LoginPage(props: PageProps<"/accedi">) {
  const sp = await props.searchParams;
  const next = safeRedirectPath(sp.next);
  if (await getCurrentUser()) redirect(next);

  return (
    <main className="mx-auto w-full max-w-sm px-4 py-12">
      <h1 className="text-2xl font-semibold">Accedi o registrati</h1>
      <p className="mt-1 text-sm text-muted">
        Gratis, in 5 secondi. Serve per scrivere recensioni, salvare la cronologia e guadagnare badge.
      </p>

      {features.devAuth && (
        <p className="mt-4 rounded-xl bg-warn-soft p-3 text-xs text-warn">
          Modalità sviluppo: Supabase non è configurato, basta un&apos;email qualsiasi. Gli indirizzi in
          ADMIN_EMAILS diventano amministratori.
        </p>
      )}

      {features.supabase && !env.emailSignup && (
        <p className="mt-4 rounded-xl bg-warn-soft p-3 text-xs text-warn">
          Le nuove registrazioni via email sono momentaneamente chiuse. Chi ha già un account può accedere
          normalmente; per registrarti usa Google.
        </p>
      )}

      <LoginForm next={next} signupOpen={!features.supabase || env.emailSignup} />

      {features.supabase && (
        <form action={signInWithGoogle} className="mt-3">
          <input type="hidden" name="next" value={next} />
          <button className="btn-secondary w-full">Continua con Google</button>
        </form>
      )}
      {sp.errore && <p className="mt-3 text-sm text-red-600">Accesso non riuscito, riprova.</p>}
    </main>
  );
}
