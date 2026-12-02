"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

interface Me {
  user: { nome: string | null; isAdmin: boolean } | null;
}

export function AccountLinks() {
  const [me, setMe] = useState<Me | null>(null);
  const pathname = usePathname();

  useEffect(() => {
    let alive = true;
    fetch("/api/me", { cache: "no-store" })
      .then((r) => r.json())
      .then((d: Me) => alive && setMe(d))
      .catch(() => alive && setMe({ user: null }));
    return () => {
      alive = false;
    };
  }, [pathname]);

  if (!me) return <span className="w-16" aria-hidden />;
  if (!me.user) {
    return (
      <Link href={`/accedi?next=${encodeURIComponent(pathname)}`} className="btn-secondary !py-1.5">
        Accedi
      </Link>
    );
  }
  return (
    <>
      {me.user.isAdmin && (
        <Link href="/admin" className="rounded-lg px-2 py-1.5 text-sm hover:bg-surface">
          Admin
        </Link>
      )}
      <Link href="/profilo" className="hidden rounded-lg px-3 py-1.5 text-sm font-medium hover:bg-surface sm:inline-flex">
        Profilo
      </Link>
    </>
  );
}
