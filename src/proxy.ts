import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { isLang, LANG_COOKIE, LANG_HEADER, splitLang } from "@/lib/i18n/locales";

/** Pagine che usano la sessione (percorso senza lingua): qui la sessione Supabase va rinnovata */
const SESSION = /^\/(accedi|profilo|admin|aggiungi|prodotto\/[^/]+\/recensisci|api\/me|api\/files|api\/account)(\/|$)/;

/** Il browser preferisce l'inglese all'italiano? (solo per la prima visita alla home) */
function prefersEnglish(req: NextRequest): boolean {
  const al = req.headers.get("accept-language") ?? "";
  const first = al.split(",")[0]?.trim().toLowerCase() ?? "";
  return first.startsWith("en");
}

/**
 * - /en/... resta in inglese, tutto il resto è italiano e viene riscritto internamente in /it/...
 * - /it/... viene reindirizzato all'indirizzo senza prefisso.
 * - Prima visita alla home con il browser in inglese (e nessuna scelta salvata): /en.
 * - Rinnova la sessione Supabase dove serve. Nessun controllo di autorizzazione qui.
 */
export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const isApi = pathname.startsWith("/api/");

  if (!isApi && (pathname === "/it" || pathname.startsWith("/it/"))) {
    const url = request.nextUrl.clone();
    url.pathname = pathname.slice(3) || "/";
    return NextResponse.redirect(url, 308);
  }

  const { lang, path } = splitLang(pathname);
  const scelta = request.cookies.get(LANG_COOKIE)?.value;
  if (!isApi && pathname === "/" && !isLang(scelta) && prefersEnglish(request)) {
    const url = request.nextUrl.clone();
    url.pathname = "/en";
    return NextResponse.redirect(url);
  }

  const reqHeaders = new Headers(request.headers);
  reqHeaders.set(LANG_HEADER, lang);
  const make = () => {
    if (isApi) return NextResponse.next({ request: { headers: reqHeaders } });
    const url = request.nextUrl.clone();
    url.pathname = `/${lang}${path === "/" ? "" : path}`;
    url.search = search;
    return NextResponse.rewrite(url, { request: { headers: reqHeaders } });
  };

  let response = make();
  const sbUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!sbUrl || !key || !SESSION.test(isApi ? pathname : path)) return response;

  const supabase = createServerClient(sbUrl, key, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (list) => {
        list.forEach(({ name, value }) => {
          request.cookies.set(name, value);
          reqHeaders.set("cookie", request.cookies.toString());
        });
        response = make();
        list.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    },
  });
  await supabase.auth.getUser();
  return response;
}

export const config = {
  // Tutto tranne file statici e route che non hanno lingua
  matcher: ["/((?!_next/|auth/|vai/|api/(?!me|files|account)|favicon|icon|manifest|robots|sitemap|sw\\.js|.*\\.[a-z0-9]+$).*)"],
};
