import { Suspense, type ReactNode } from "react";
import Link from "next/link";
import { Search } from "lucide-react";
import { BRAND_ICON as Brand } from "@/lib/nav";
import { MobileNav, SideNav, TopTabs } from "./NavLinks";
import { LiveTicker } from "./LiveTicker";

function TopBar() {
  return (
    <header className="border-line bg-page flex h-16 shrink-0 items-center gap-6 border-b px-5">
      <Link href="/" className="flex shrink-0 items-center gap-2.5">
        <span className="bg-sol text-ink-inverse flex size-8 items-center justify-center rounded-lg">
          <Brand size={16} />
        </span>
        <span className="text-lg font-semibold tracking-tight">Survival</span>
      </Link>
      <TopTabs />
      <div className="ml-auto flex items-center gap-3">
        <Link
          href="/bag"
          className="bg-surface-pill text-ink-muted hover:bg-line hidden h-10 w-56 items-center gap-2 rounded-full px-4 text-sm transition-colors md:flex"
        >
          <Search size={14} className="text-ink" />
          Look up a wallet…
        </Link>
        <Link
          href="/bag"
          className="bg-accent text-ink-inverse hover:bg-accent-hover flex h-10 items-center rounded-full px-5 text-sm font-semibold transition-colors"
        >
          Check my bag
        </Link>
      </div>
    </header>
  );
}

function LiveBar() {
  return (
    <div className="border-line flex h-11 shrink-0 items-center gap-3 border-b pl-5">
      <span className="bg-accent text-ink-inverse rounded-md px-2 py-0.5 font-mono text-xs font-bold tracking-widest">LIVE</span>
      <Suspense fallback={<span className="text-ink-muted font-mono text-sm">Loading Solana metrics…</span>}>
        <LiveTicker />
      </Suspense>
    </div>
  );
}

export function Shell({ children }: { children: ReactNode }) {
  return (
    <div className="flex h-dvh flex-col">
      <TopBar />
      <LiveBar />
      <MobileNav />
      <div className="flex min-h-0 flex-1">
        <aside className="border-line bg-page hidden w-60 shrink-0 flex-col gap-5 overflow-y-auto border-r px-3 py-5 lg:flex">
          <SideNav />
          <p className="text-ink-muted mt-auto px-3 text-xs">
            Data by{" "}
            <a href="https://www.coingecko.com/en/api" target="_blank" rel="noreferrer" className="text-accent hover:underline">
              CoinGecko
            </a>
          </p>
        </aside>
        <main className="min-w-0 flex-1 overflow-y-auto">
          <div className="mx-auto flex max-w-7xl flex-col gap-5 p-5">
            {children}
            <p className="text-ink-muted text-xs">
              Data by{" "}
              <a href="https://www.coingecko.com/en/api" target="_blank" rel="noreferrer" className="hover:text-ink underline">
                CoinGecko
              </a>
              . Not financial advice.
            </p>
          </div>
        </main>
      </div>
    </div>
  );
}
