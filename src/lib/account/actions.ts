"use server";

import { revalidateLocalized } from "@/lib/i18n/revalidate";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { DEV_COOKIE } from "@/lib/auth/session";
import { getCurrentUser } from "@/lib/auth/session";
import { supabaseServer } from "@/lib/auth/supabase";
import { features } from "@/lib/env";
import { deleteAccount } from "./service";

export interface DeleteState {
  error?: string;
}

export async function deleteAccountAction(_: DeleteState, form: FormData): Promise<DeleteState> {
  const user = await getCurrentUser();
  if (!user) redirect("/accedi");
  if (form.get("conferma") !== "ELIMINA") return { error: "Scrivi ELIMINA per confermare." };

  const { productSlugs } = await deleteAccount(user.id);
  for (const slug of productSlugs) revalidateLocalized(`/prodotto/${slug}`);

  if (features.supabase) await (await supabaseServer()).auth.signOut().catch(() => undefined);
  (await cookies()).delete(DEV_COOKIE);
  redirect("/?account=eliminato");
}
