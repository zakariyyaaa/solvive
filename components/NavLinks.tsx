"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { NAV, TABS } from "@/lib/nav";

export function TopTabs() {
  const path = usePathname();
  return (
    <nav className="bg-surface-pill ml-6 hidden items-center gap-1 rounded-full p-1 text-sm lg:flex">
      {TABS.map((t) => {
        const active = t.match ? t.match.includes(path) : path === t.href;
        return (
          <Link
            key={t.href}
            href={t.href}
            className={
              active
                ? "bg-surface text-accent shadow-pill rounded-full px-4 py-1.5 font-medium"
                : "text-ink-secondary hover:text-ink rounded-full px-4 py-1.5 transition-colors"
            }
          >
            {t.label}
          </Link>
        );
      })}
    </nav>
  );
}

export function SideNav() {
  const path = usePathname();
  return (
    <>
      {NAV.map((g) => (
        <div key={g.title}>
          <p className="text-ink-muted px-3 pb-1.5 text-xs font-medium tracking-wide uppercase">{g.title}</p>
          <ul className="flex flex-col gap-0.5">
            {g.items.map((item) => {
              const Icon = item.icon;
              const active = path === item.href;
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className={
                      active
                        ? "bg-accent-soft text-accent flex items-center gap-2 rounded-lg px-3 py-1.5 text-sm font-medium"
                        : "text-ink-secondary hover:bg-surface-sunken hover:text-accent flex items-center gap-2 rounded-lg px-3 py-1.5 text-sm transition-colors"
                    }
                  >
                    <Icon size={18} />
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </>
  );
}

export function MobileNav() {
  const path = usePathname();
  return (
    <nav className="border-line bg-surface flex gap-1 overflow-x-auto border-b px-3 py-2 lg:hidden">
      {NAV.flatMap((g) => g.items).map((item) => (
        <Link
          key={item.href}
          href={item.href}
          className={
            path === item.href
              ? "bg-accent-soft text-accent shrink-0 rounded-full px-3 py-1.5 text-sm font-medium"
              : "text-ink-secondary shrink-0 rounded-full px-3 py-1.5 text-sm"
          }
        >
          {item.label}
        </Link>
      ))}
    </nav>
  );
}
