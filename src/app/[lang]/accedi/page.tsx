import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { signInWithGoogle } from "@/lib/auth/actions";
import { getCurrentUser } from "@/lib/auth/session";
import { env, features } from "@/lib/env";
import { safeRedirectPath } from "@/lib/security";
import { Icon } from "@/components/Icon";
import { getI18n } from "@/lib/i18n/server";
import { LoginForm } from "./LoginForm";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t("Accedi", "Sign in"), robots: { index: false } };
}

function GoogleLogo() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden>
      <path fill="#4285F4" d="M22.6 12.2c0-.8-.1-1.5-.2-2.2H12v4.2h5.9a5 5 0 0 1-2.2 3.3v2.7h3.6c2.1-1.9 3.3-4.8 3.3-8z" />
      <path fill="#34A853" d="M12 23c3 0 5.5-1 7.3-2.7l-3.6-2.8c-1 .7-2.2 1.1-3.7 1.1-2.9 0-5.3-1.9-6.2-4.5H2.1v2.9A11 11 0 0 0 12 23z" />
      <path fill="#FBBC05" d="M5.8 14.1a6.6 6.6 0 0 1 0-4.2V7H2.1a11 11 0 0 0 0 10z" />
      <path fill="#EA4335" d="M12 5.4c1.6 0 3.1.6 4.2 1.7l3.2-3.2A11 11 0 0 0 2.1 7l3.7 2.9C6.7 7.3 9.1 5.4 12 5.4z" />
    </svg>
  );
}

const PERKS = [
  ["Scrivi recensioni e ottieni il badge verificato", "Write reviews and earn the verified badge"],
  ["Accumula punti e badge", "Collect points and badges"],
  ["Gratis, senza password", "Free, no password"],
] as const;

export default async function LoginPage(props: PageProps<"/[lang]/accedi">) {
  const sp = await props.searchParams;
  const { t, p } = await getI18n();
  const next = safeRedirectPath(sp.next, p("/"));
  if (await getCurrentUser()) redirect(next);

  return (
    <main className="mx-auto w-full max-w-sm px-4 py-5 sm:py-16">
      <div className="text-center">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/icon.svg" alt="" width={56} height={56} className="mx-auto h-11 w-11 rounded-2xl shadow-lg shadow-accent/20 sm:h-14 sm:w-14" />
        <h1 className="mt-3 text-2xl font-medium sm:mt-5 sm:text-3xl">{t("Accedi o registrati", "Sign in or sign up")}</h1>
        <p className="mt-2 text-sm text-muted">{t("Un solo passaggio, niente password da ricordare.", "Just one step, no password to remember.")}</p>
      </div>

      <div className="card mt-5 p-5 sm:mt-8">
        {features.devAuth && (
          <p className="mb-4 rounded-xl bg-warn-soft p-3 text-xs text-warn">
            {t(
              "Modalità sviluppo: Supabase non è configurato, basta un'email qualsiasi. Gli indirizzi in ADMIN_EMAILS diventano amministratori.",
              "Development mode: Supabase isn't configured, any email will do. Addresses in ADMIN_EMAILS become admins.",
            )}
          </p>
        )}

        {features.supabase && (
          <>
            <form action={signInWithGoogle}>
              <input type="hidden" name="next" value={next} />
              <button className="btn-secondary w-full !py-3">
                <GoogleLogo /> {t("Continua con Google", "Continue with Google")}
              </button>
            </form>
            <div className="my-5 flex items-center gap-3 text-xs text-muted">
              <span className="h-px flex-1 bg-border" /> {t("oppure", "or")} <span className="h-px flex-1 bg-border" />
            </div>
          </>
        )}

        {features.supabase && !env.emailSignup && (
          <p className="mb-3 text-xs text-muted">
            {t(
              "Le nuove registrazioni via email sono momentaneamente chiuse: chi ha già un account può accedere, per registrarti usa Google.",
              "New sign-ups by email are closed for now: if you already have an account you can sign in, to sign up use Google.",
            )}
          </p>
        )}

        <LoginForm next={next} signupOpen={!features.supabase || env.emailSignup} />
        {sp.errore && (
          <p role="alert" className="mt-3 text-sm text-red-600 dark:text-red-400">
            {t("Accesso non riuscito, riprova.", "Sign-in failed, please try again.")}
          </p>
        )}
      </div>

      <ul className="mt-6 space-y-2 text-sm text-muted">
        {PERKS.map(([it, en]) => (
          <li key={it} className="flex items-center gap-2">
            <Icon name="check" className="text-ok" /> {t(it, en)}
          </li>
        ))}
      </ul>
    </main>
  );
}
