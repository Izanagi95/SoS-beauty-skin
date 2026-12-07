import "server-only";
import { getCurrentUser } from "@/lib/auth/session";
import { SKIN_TYPES } from "@/lib/catalog/attributes";
import { prisma } from "@/lib/db/prisma";

/** Valore del parametro `pelle` che vuol dire "nessun filtro", anche se il profilo ne ha uno. */
export const ALL_SKINS = "tutte";

/**
 * Tipo di pelle da usare come filtro: quello scelto nella pagina, altrimenti quello del profilo.
 * `fromProfile` dice se arriva dal profilo (per spiegarlo accanto ai filtri).
 */
export async function skinFilter(param: string | undefined): Promise<{ pelle?: string; fromProfile: boolean }> {
  if (param === ALL_SKINS) return { fromProfile: false };
  if (param && param in SKIN_TYPES) return { pelle: param, fromProfile: false };
  const user = await getCurrentUser();
  if (!user) return { fromProfile: false };
  const profile = await prisma.profile.findUnique({ where: { userId: user.id }, select: { tipoPelle: true } });
  const saved = profile?.tipoPelle;
  return saved && saved in SKIN_TYPES ? { pelle: saved, fromProfile: true } : { fromProfile: false };
}
