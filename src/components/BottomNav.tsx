"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useI18n } from "@/lib/i18n/client";
import { Icon, type IconName } from "./Icon";

const ITEMS: { href: string; it: string; en: string; icon: IconName }[] = [
  { href: "/", it: "Home", en: "Home", icon: "home" },
  { href: "/cerca", it: "Cerca", en: "Search", icon: "search" },
  { href: "/scansiona", it: "Scansiona", en: "Scan", icon: "scan" },
  { href: "/tendenze", it: "Tendenze", en: "Trending", icon: "trend" },
  { href: "/profilo", it: "Profilo", en: "Profile", icon: "user" },
];

/** Barra di navigazione fissa in basso, solo su telefono. */
export function BottomNav() {
  const { t, p } = useI18n();
  const pathname = usePathname();
  return (
    <nav
      aria-label={t("Navigazione principale", "Main navigation")}
      className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur sm:hidden"
    >
      <ul className="grid grid-cols-5">
        {ITEMS.map(({ href, it, en, icon }) => {
          const to = p(href);
          const active = href === "/" ? pathname === to : pathname.startsWith(to);
          const scan = href === "/scansiona";
          return (
            <li key={href}>
              <Link
                href={to}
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
                {t(it, en)}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
