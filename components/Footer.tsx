import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { NAV } from "@/lib/nav";
import { BrandMark } from "./BrandMark";
import { COINGECKO_URL } from "@/components/Attribution";

const COLUMNS = [
  {
    title: "Market",
    hrefs: ["/memecoin-season", "/narratives", "/dex-dominance", "/rainbow"],
  },
  { title: "Positioning", hrefs: ["/derivatives", "/treasuries", "/survival"] },
  { title: "Tools", hrefs: ["/community", "/bag", "/method"] },
];

const ITEMS = new Map(NAV.flatMap((g) => g.items).map((i) => [i.href, i]));

export function Footer() {
  return (
    <footer className="bg-surface border-line flex flex-col border p-1.5">
      <div className="bg-surface-sunken border-line-strong border-hairline grid gap-10 p-6 md:grid-cols-2 md:p-8 xl:grid-cols-5">
        <div className="xl:col-span-2">
          <p className="text-2xl font-semibold tracking-tight">
            Is your bag still alive?
          </p>
          <p className="text-ink-muted mt-2 max-w-sm text-sm">
            Paste a Solana wallet and see which of its tokens still trade.
          </p>
          <Link
            href="/bag"
            className="group bg-accent text-ink-inverse hover:bg-accent-hover mt-5 inline-flex h-10 items-center gap-2 px-5 text-sm font-semibold transition-colors"
          >
            Check my bag
            <ArrowRight
              size={16}
              className="transition-transform group-hover:translate-x-0.5"
            />
          </Link>
        </div>
        {COLUMNS.map((col) => (
          <nav key={col.title} aria-label={col.title}>
            <p className="text-ink-muted text-xs tracking-widest uppercase">
              {col.title}
            </p>
            <ul className="mt-4 flex flex-col gap-2.5 text-sm">
              {col.hrefs.map((href) => {
                const item = ITEMS.get(href)!;
                return (
                  <li key={href}>
                    <Link
                      href={href}
                      className="text-ink-secondary hover:text-accent flex items-center gap-2 transition-colors"
                    >
                      <item.icon size={14} className="shrink-0" />
                      {item.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>
        ))}
      </div>
      <div className="text-ink-muted flex flex-wrap items-center justify-between gap-3 px-3.5 pt-3 pb-1.5 text-xs">
        <span className="flex items-center gap-2">
          <BrandMark className="text-accent h-3.5" />
          <span className="text-ink font-semibold">Solvive</span>
          <span>· Who survives on Solana.</span>
        </span>
        <span className="flex items-center gap-4">
          <a
            href={COINGECKO_URL}
            target="_blank"
            rel="noreferrer"
            className="hover:text-ink inline-flex items-center gap-1 transition-colors"
          >
            Data provided by CoinGecko
            <ArrowUpRight size={12} />
          </a>
          <span>Not financial advice.</span>
        </span>
      </div>
    </footer>
  );
}
