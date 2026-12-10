"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { NAV, TABS } from "@/lib/nav";

export function TopTabs() {
  const path = usePathname();
  return (
    <nav className="ml-6 hidden h-full items-center gap-1 text-sm lg:flex">
      {TABS.map((t) => {
        const active = t.match ? t.match.includes(path) : path === t.href;
        return (
          <Link
            key={t.href}
            href={t.href}
            className={`relative flex h-full items-center px-1 ${active ? "text-ink" : "text-ink-secondary hover:text-ink"}`}
          >
            <span className={`rounded-xl px-4 py-2 font-medium transition-colors ${active ? "bg-surface-pill" : ""}`}>{t.label}</span>
            {active && <span className="bg-accent absolute inset-x-3 bottom-0 h-0.5 rounded-full" />}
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
                        ? "bg-surface-pill text-ink flex items-center gap-2 rounded-lg px-3 py-1.5 text-sm font-medium"
                        : "text-ink-secondary hover:bg-surface-sunken hover:text-ink flex items-center gap-2 rounded-lg px-3 py-1.5 text-sm transition-colors"
                    }
                  >
                    <Icon size={18} className={active ? "text-accent" : ""} />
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
    <nav className="border-line bg-page flex gap-1 overflow-x-auto border-b px-3 py-2 lg:hidden">
      {NAV.flatMap((g) => g.items).map((item) => (
        <Link
          key={item.href}
          href={item.href}
          className={
            path === item.href
              ? "bg-surface-pill text-accent shrink-0 rounded-full px-3 py-1.5 text-sm font-medium"
              : "text-ink-secondary shrink-0 rounded-full px-3 py-1.5 text-sm"
          }
        >
          {item.label}
        </Link>
      ))}
    </nav>
  );
}
