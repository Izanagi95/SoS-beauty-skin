import { getCurrentUser } from "@/lib/auth/session";

export async function GET() {
  const user = await getCurrentUser();
  return Response.json(
    { user: user ? { nome: user.nome, isAdmin: user.isAdmin } : null },
    { headers: { "cache-control": "private, no-store" } },
  );
}
