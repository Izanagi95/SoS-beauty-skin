import { revalidatePath } from "next/cache";
import { LANGS } from "./locales";

/** Rigenera una pagina in tutte le lingue (internamente stanno in /it/... e /en/...). */
export function revalidateLocalized(path: string) {
  for (const lang of LANGS) revalidatePath(`/${lang}${path === "/" ? "" : path}`);
}
