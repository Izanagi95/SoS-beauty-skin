import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

/**
 * Rinnova la sessione Supabase (se configurato). Nessun controllo di autorizzazione qui:
 * i permessi sono verificati nelle pagine e nelle server action.
 */
export async function proxy(request: NextRequest) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return NextResponse.next();

  let response = NextResponse.next({ request });
  const supabase = createServerClient(url, key, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (list) => {
        list.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        list.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    },
  });
  await supabase.auth.getUser();
  return response;
}

export const config = {
  // Solo dove serve la sessione: le pagine prodotto restano statiche
  matcher: ["/accedi", "/profilo/:path*", "/admin/:path*", "/aggiungi", "/prodotto/:slug/recensisci", "/api/me", "/api/files/:path*", "/api/account/:path*"],
};
