"use server";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { env, features } from "@/lib/env";
import { getActionI18n } from "@/lib/i18n/server";
import { clientIp, rateLimit, safeRedirectPath } from "@/lib/security";
import { DEV_COOKIE, encodeDevSession } from "./session";
import { supabaseServer } from "./supabase";

export interface AuthState {
  error?: string;
  sent?: boolean;
}

const safeNext = (raw: FormDataEntryValue | null, home: string) => safeRedirectPath(raw, home);

async function origin(): Promise<string> {
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host");
  const proto = h.get("x-forwarded-proto") ?? "http";
  return host ? `${proto}://${host}` : env.siteUrl;
}


export async function sendMagicLink(_: AuthState, form: FormData): Promise<AuthState> {
  const { t, p, lang } = await getActionI18n();
  const emailSchema = z.string().trim().toLowerCase().email(t("Email non valida", "Invalid email"));
  const email = emailSchema.safeParse(form.get("email"));
  if (!email.success) return { error: email.error.issues[0].message };
  const next = safeNext(form.get("next"), p("/"));
  const ip = clientIp(await headers());
  // Il limite per IP protegge l'invio delle email: il login di sviluppo non ne manda (e i test accedono molte volte)
  const ipOk = features.devAuth || rateLimit(`login:${ip}`, 10, 15 * 60_000);
  if (!ipOk || !rateLimit(`login:${email.data}`, 5, 15 * 60_000)) {
    return { error: t("Troppi tentativi, riprova tra qualche minuto.", "Too many attempts, try again in a few minutes.") };
  }

  if (features.devAuth) {
    (await cookies()).set(DEV_COOKIE, encodeDevSession(email.data), {
      httpOnly: true,
      sameSite: "lax",
      secure: env.isProduction,
      path: "/",
      maxAge: 60 * 60 * 24 * 30,
    });
    redirect(next);
  }
  if (!features.supabase) return { error: t("Accesso non configurato", "Sign-in is not configured") };

  const sb = await supabaseServer();
  const { error } = await sb.auth.signInWithOtp({
    email: email.data,
    // Con le registrazioni chiuse Supabase non crea nuovi utenti: entrano solo gli account esistenti
    options: {
      shouldCreateUser: env.emailSignup,
      // Lingua per il modello dell'email su Supabase ({{ .Data.lang }}, salvata alla registrazione)
      data: { lang },
      emailRedirectTo: `${await origin()}/auth/callback?next=${encodeURIComponent(next)}` },
  });
  // Email sconosciuta con registrazioni chiuse: stessa risposta di un invio riuscito,
  // per non rivelare quali email hanno un account.
  if (error && !(!env.emailSignup && (error.code === "otp_disabled" || error.code === "signup_disabled"))) {
    return { error: t("Invio non riuscito, riprova tra poco.", "Sending failed, please try again shortly.") };
  }
  return { sent: true };
}

export async function signInWithGoogle(form: FormData) {
  const { p } = await getActionI18n();
  if (!features.supabase) redirect(p("/accedi"));
  const next = safeNext(form.get("next"), p("/"));
  const sb = await supabaseServer();
  const { data, error } = await sb.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: `${await origin()}/auth/callback?next=${encodeURIComponent(next)}` },
  });
  if (error || !data.url) redirect(p("/accedi?errore=google"));
  redirect(data.url);
}

export async function signOut() {
  if (features.supabase) await (await supabaseServer()).auth.signOut();
  (await cookies()).delete(DEV_COOKIE);
  redirect((await getActionI18n()).p("/"));
}
