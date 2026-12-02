import { exportUserData } from "@/lib/account/service";
import { getCurrentUser } from "@/lib/auth/session";

/** Scarica i propri dati in JSON. */
export async function GET() {
  const user = await getCurrentUser();
  if (!user) return new Response("Non autorizzato", { status: 401 });
  const data = await exportUserData(user.id);
  return new Response(JSON.stringify(data, null, 2), {
    headers: {
      "content-type": "application/json; charset=utf-8",
      "content-disposition": 'attachment; filename="i-miei-dati.json"',
      "cache-control": "private, no-store",
    },
  });
}
