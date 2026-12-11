"use server";

import { revalidateLocalized } from "@/lib/i18n/revalidate";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { DEV_COOKIE } from "@/lib/auth/session";
import { getCurrentUser } from "@/lib/auth/session";
import { supabaseServer } from "@/lib/auth/supabase";
import { features } from "@/lib/env";
import { getActionI18n } from "@/lib/i18n/server";
import { deleteAccount } from "./service";

export interface DeleteState {
  error?: string;
}

export async function deleteAccountAction(_: DeleteState, form: FormData): Promise<DeleteState> {
  const { t, p } = await getActionI18n();
  const user = await getCurrentUser();
  if (!user) redirect(p("/accedi"));
  // Parola di conferma nella lingua della pagina (si accettano entrambe)
  const conferma = String(form.get("conferma") ?? "").trim().toUpperCase();
  if (conferma !== "ELIMINA" && conferma !== "DELETE")
    return { error: t("Scrivi ELIMINA per confermare.", "Type DELETE to confirm.") };

  const { productSlugs } = await deleteAccount(user.id);
  for (const slug of productSlugs) revalidateLocalized(`/prodotto/${slug}`);

  if (features.supabase) await (await supabaseServer()).auth.signOut().catch(() => undefined);
  (await cookies()).delete(DEV_COOKIE);
  redirect(p("/?account=eliminato"));
}
