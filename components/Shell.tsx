import { Suspense, type ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { Search } from "lucide-react";
import { BRAND_ICON as Brand } from "@/lib/nav";
import { MobileNav, TopNav } from "./NavLinks";
import { LiveTicker } from "./LiveTicker";
import { Footer } from "./Footer";
import { AccountButton } from "./AccountButton";
import grid from "@/public/bg-grid.png";
import cloud from "@/public/bg-cloud.png";

function TopBar() {
  return (
    <header className="border-line bg-page flex h-16 shrink-0 items-center gap-6 border-b px-5">
      <Link href="/" className="flex shrink-0 items-center gap-2.5">
        <span className="bg-sol text-ink-inverse flex size-8 items-center justify-center rounded-lg">
          <Brand size={16} />
        </span>
        <span className="text-lg font-semibold tracking-tight">Solvive</span>
      </Link>
      <TopNav />
      <div className="ml-auto flex items-center gap-3">
        <Link
          href="/bag"
          className="bg-surface-pill text-ink-muted hover:bg-line hidden h-10 w-56 items-center gap-2 px-4 text-sm transition-colors md:flex"
        >
          <Search size={14} className="text-ink" />
          Look up a wallet…
        </Link>
        <AccountButton />
      </div>
    </header>
  );
}

// Sits outside the scrolling <main>, so it stays put while the cards scroll over it.
function Backdrop() {
  return (
    <div
      aria-hidden
      className="pointer-events-none absolute inset-0 -z-10 overflow-hidden"
    >
      <Image
        src={cloud}
        alt=""
        sizes="18rem"
        className="anim-float absolute top-32 -left-12 hidden w-36 opacity-80 md:block"
      />
      <Image
        src={cloud}
        alt=""
        sizes="18rem"
        className="anim-float-slow absolute top-72 -right-12 hidden w-36 -scale-x-100 opacity-80 md:block"
      />
      <Image
        src={grid}
        alt=""
        sizes="100vw"
        className="fade-top absolute inset-x-0 bottom-0 w-full opacity-45"
      />
    </div>
  );
}

function LiveBar() {
  return (
    <div className="border-line flex h-11 shrink-0 items-center gap-3 border-b pl-5">
      <span className="bg-accent text-ink-inverse rounded-md px-2 py-0.5 font-mono text-xs font-bold tracking-widest">
        LIVE
      </span>
      <Suspense
        fallback={
          <span className="text-ink-muted font-mono text-sm">
            Loading Solana metrics…
          </span>
        }
      >
        <LiveTicker />
      </Suspense>
    </div>
  );
}

export function Shell({ children }: { children: ReactNode }) {
  return (
    <div className="flex h-dvh flex-col">
      <LiveBar />
      <TopBar />
      <MobileNav />
      <div className="relative isolate min-h-0 flex-1">
        <Backdrop />
        <main className="h-full min-w-0 overflow-y-auto">
          <div className="mx-auto flex max-w-7xl flex-col gap-3 p-5">
            {children}
            <Footer />
          </div>
        </main>
      </div>
    </div>
  );
}
