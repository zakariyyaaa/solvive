import type { ReactNode } from "react";
import { BookOpen, ChartSpline, LayoutGrid, Rocket, Search, Table2, Wallet } from "lucide-react";
import { LAUNCHPADS } from "@/lib/launchpads";
import { SERIES } from "./SurvivalChart";

const TABS = [
  { href: "#overview", label: "Overview" },
  { href: "#launchpads", label: "Launchpads" },
  { href: "#bag", label: "Your bag" },
  { href: "#method", label: "Method" },
];

const GROUPS = [
  {
    title: "Survival",
    items: [
      { href: "#overview", label: "Overview", icon: LayoutGrid },
      { href: "#curve", label: "Survival curve", icon: ChartSpline },
      { href: "#launchpads", label: "Launchpad table", icon: Table2 },
    ],
  },
  {
    title: "Wallet",
    items: [{ href: "#bag", label: "Your bag", icon: Wallet }],
  },
  {
    title: "About",
    items: [{ href: "#method", label: "Method", icon: BookOpen }],
  },
];

function TopBar() {
  return (
    <header className="border-line bg-surface flex h-16 shrink-0 items-center gap-6 border-b px-5">
      <a href="#overview" className="flex shrink-0 items-center gap-2.5">
        <span className="bg-accent text-ink-inverse flex size-8 items-center justify-center rounded-lg">
          <Rocket size={16} />
        </span>
        <span className="text-lg font-semibold tracking-tight">Survival</span>
      </a>
      <nav className="bg-surface-pill ml-6 hidden items-center gap-1 rounded-full p-1 text-sm lg:flex">
        {TABS.map((t, i) => (
          <a
            key={t.href}
            href={t.href}
            className={
              i === 0
                ? "bg-surface text-accent shadow-pill rounded-full px-4 py-1.5 font-medium"
                : "text-ink-secondary hover:text-ink rounded-full px-4 py-1.5 transition-colors"
            }
          >
            {t.label}
          </a>
        ))}
      </nav>
      <div className="ml-auto flex items-center gap-3">
        <a
          href="#bag"
          className="bg-surface-pill text-ink-muted hover:bg-line hidden h-10 w-56 items-center gap-2 rounded-full px-4 text-sm transition-colors md:flex"
        >
          <Search size={14} className="text-ink" />
          Look up a wallet…
        </a>
        <a
          href="#bag"
          className="bg-accent text-ink-inverse hover:bg-accent-hover flex h-10 items-center rounded-full px-5 text-sm font-medium transition-colors"
        >
          Check my bag
        </a>
      </div>
    </header>
  );
}

function Sidebar() {
  return (
    <aside className="border-line bg-surface hidden w-60 shrink-0 flex-col gap-6 overflow-y-auto border-r px-3 py-5 lg:flex">
      {GROUPS.map((g, gi) => (
        <div key={g.title}>
          <p className="text-ink-muted px-3 pb-2 text-xs font-medium tracking-wide uppercase">{g.title}</p>
          <ul className="flex flex-col gap-0.5">
            {g.items.map((item, ii) => {
              const active = gi === 0 && ii === 0;
              const Icon = item.icon;
              return (
                <li key={item.href}>
                  <a
                    href={item.href}
                    className={
                      active
                        ? "bg-accent-soft text-accent flex items-center gap-2 rounded-lg px-3 py-1.5 text-sm font-medium"
                        : "text-ink-secondary hover:bg-surface-sunken hover:text-accent flex items-center gap-2 rounded-lg px-3 py-1.5 text-sm transition-colors"
                    }
                  >
                    <Icon size={18} />
                    {item.label}
                  </a>
                </li>
              );
            })}
          </ul>
          {gi === 0 && (
            <>
              <p className="text-ink-muted px-3 pt-6 pb-2 text-xs font-medium tracking-wide uppercase">Launchpads</p>
              <ul className="flex flex-col gap-0.5">
                {LAUNCHPADS.map((l, i) => (
                  <li key={l.dex}>
                    <a
                      href={l.site}
                      target="_blank"
                      rel="noreferrer"
                      className="text-ink-secondary hover:bg-surface-sunken hover:text-accent flex items-center gap-2.5 rounded-lg px-3 py-1.5 text-sm transition-colors"
                    >
                      <span className="size-2.5 rounded-full" style={{ background: `var(--color-${SERIES[i]})` }} />
                      {l.name}
                    </a>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      ))}
      <p className="text-ink-muted mt-auto px-3 text-xs">
        Data by{" "}
        <a href="https://www.coingecko.com/en/api" target="_blank" rel="noreferrer" className="text-accent hover:underline">
          CoinGecko
        </a>
      </p>
    </aside>
  );
}

export function Shell({ children }: { children: ReactNode }) {
  return (
    <div className="flex h-dvh flex-col">
      <TopBar />
      <div className="flex min-h-0 flex-1">
        <Sidebar />
        <main className="min-w-0 flex-1 overflow-y-auto scroll-smooth">
          <div className="mx-auto flex max-w-7xl flex-col gap-5 p-5">{children}</div>
        </main>
      </div>
    </div>
  );
}
