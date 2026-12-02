import { NextResponse, type NextRequest } from "next/server";
import { supabaseServer } from "@/lib/auth/supabase";
import { features } from "@/lib/env";
import { safeRedirectPath } from "@/lib/security";

/** Ritorno da magic link / Google: scambia il codice con la sessione. */
export async function GET(req: NextRequest) {
  const code = req.nextUrl.searchParams.get("code");
  const next = safeRedirectPath(req.nextUrl.searchParams.get("next"));

  if (features.supabase && code) {
    const sb = await supabaseServer();
    const { error } = await sb.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(new URL(next, req.url));
  }
  return NextResponse.redirect(new URL("/accedi?errore=link", req.url));
}
