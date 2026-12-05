"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon, type IconName } from "./Icon";

const ITEMS: { href: string; label: string; icon: IconName }[] = [
  { href: "/", label: "Home", icon: "home" },
  { href: "/cerca", label: "Cerca", icon: "search" },
  { href: "/scansiona", label: "Scansiona", icon: "scan" },
  { href: "/tendenze", label: "Tendenze", icon: "trend" },
  { href: "/profilo", label: "Profilo", icon: "user" },
];

/** Barra di navigazione fissa in basso, solo su telefono. */
export function BottomNav() {
  const pathname = usePathname();
  return (
    <nav
      aria-label="Navigazione principale"
      className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur sm:hidden"
    >
      <ul className="grid grid-cols-5">
        {ITEMS.map(({ href, label, icon }) => {
          const active = href === "/" ? pathname === "/" : pathname.startsWith(href);
          const scan = href === "/scansiona";
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={`flex flex-col items-center gap-1 py-2 text-[11px] font-medium ${active ? "text-accent" : "text-muted"}`}
              >
                {scan ? (
                  <span className="-mt-5 flex h-12 w-12 items-center justify-center rounded-full bg-accent text-white shadow-lg shadow-accent/30 dark:text-stone-950">
                    <Icon name={icon} className="h-6 w-6" />
                  </span>
                ) : (
                  <Icon name={icon} className="h-6 w-6" />
                )}
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
