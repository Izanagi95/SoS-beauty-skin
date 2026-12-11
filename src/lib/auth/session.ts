import "server-only";
import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { prisma } from "@/lib/db/prisma";
import { env, features } from "@/lib/env";
import { getActionI18n } from "@/lib/i18n/server";
import { pseudonym } from "@/lib/security";
import { supabaseServer } from "./supabase";

export interface CurrentUser {
  id: string;
  email: string;
  nome: string | null;
  isAdmin: boolean;
}

export const DEV_COOKIE = "dev_session";
const DEV_SECRET = process.env.DEV_AUTH_SECRET ?? "dev-only-secret";

/** UUID deterministico dall'email (solo login di sviluppo). */
export function devUserId(email: string): string {
  const h = createHash("sha256").update(email.toLowerCase()).digest("hex");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-4${h.slice(13, 16)}-8${h.slice(17, 20)}-${h.slice(20, 32)}`;
}

function sign(value: string): string {
  return createHmac("sha256", DEV_SECRET).update(value).digest("hex");
}

export function encodeDevSession(email: string): string {
  const v = Buffer.from(email.toLowerCase()).toString("base64url");
  return `${v}.${sign(v)}`;
}

function decodeDevSession(raw: string | undefined): string | null {
  if (!raw) return null;
  const [v, sig] = raw.split(".");
  if (!v || !sig) return null;
  const expected = Buffer.from(sign(v));
  const got = Buffer.from(sig);
  if (expected.length !== got.length || !timingSafeEqual(expected, got)) return null;
  return Buffer.from(v, "base64url").toString();
}

async function readIdentity(): Promise<{ id: string; email: string } | null> {
  // Legge sempre i cookie: rende dinamica ogni pagina che dipende dall'utente
  const store = await cookies();
  if (features.supabase) {
    const sb = await supabaseServer();
    const { data } = await sb.auth.getUser();
    if (!data.user) return null;
    return { id: data.user.id, email: data.user.email ?? "" };
  }
  if (features.devAuth) {
    const email = decodeDevSession(store.get(DEV_COOKIE)?.value);
    return email ? { id: devUserId(email), email } : null;
  }
  return null;
}

/** Utente della richiesta corrente (con profilo creato al primo accesso). */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const identity = await readIdentity();
  if (!identity) return null;
  const isListedAdmin = env.adminEmails.includes(identity.email.toLowerCase());
  const profile = await prisma.profile.upsert({
    where: { userId: identity.id },
    // ADMIN_EMAILS è la fonte di verità: chi viene tolto dalla lista perde il ruolo
    update: { email: identity.email, ruolo: isListedAdmin ? "admin" : "utente" },
    create: {
      userId: identity.id,
      email: identity.email,
      nome: pseudonym(identity.id),
      ruolo: isListedAdmin ? "admin" : "utente",
    },
  });
  return { id: identity.id, email: identity.email, nome: profile.nome, isAdmin: profile.ruolo === "admin" };
});

/** `next` è il percorso senza lingua: qui diventa quello nella lingua della richiesta. */
export async function requireUser(next = "/"): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) {
    const { p } = await getActionI18n();
    redirect(p(`/accedi?next=${encodeURIComponent(p(next))}`));
  }
  return user;
}

export async function requireAdmin(): Promise<CurrentUser> {
  const user = await requireUser("/admin");
  if (!user.isAdmin) redirect((await getActionI18n()).p("/"));
  return user;
}
