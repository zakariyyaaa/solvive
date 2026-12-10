import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

export function IndicatorCard({
  href,
  subtitle,
  title,
  value,
  insight,
  children,
  className = "",
}: {
  href: string;
  subtitle: string;
  title: string;
  value: ReactNode;
  insight: ReactNode;
  children?: ReactNode;
  className?: string;
}) {
  return (
    <Link
      href={href}
      className={`group bg-surface border-line rounded-card hover:border-line-strong flex flex-col border p-1.5 transition-colors ${className}`}
    >
      <div className="flex items-start justify-between gap-3 px-3.5 pt-3 pb-3">
        <div className="min-w-0">
          <p className="font-semibold">{title}</p>
          <p className="text-ink-muted truncate text-sm">{subtitle}</p>
        </div>
        <ArrowUpRight size={18} className="text-ink-muted group-hover:text-accent shrink-0 transition-colors" />
      </div>
      <div className="bg-surface-sunken border-line-strong flex flex-1 flex-col gap-3 rounded-xl border p-4">
        <p className="font-mono text-2xl font-semibold tracking-tight">{value}</p>
        {children && <div className="py-1">{children}</div>}
        <p className="text-ink-secondary mt-auto text-sm">{insight}</p>
      </div>
    </Link>
  );
}

export function CardFallback({ title }: { title: string }) {
  return (
    <div className="bg-surface border-line rounded-card flex min-h-64 flex-col border p-1.5">
      <p className="px-3.5 pt-3 pb-3 font-semibold">{title}</p>
      <div className="bg-surface-sunken border-line-strong flex flex-1 flex-col gap-3 rounded-xl border p-4">
        <div className="bg-line-strong h-8 w-24 animate-pulse rounded-lg" />
        <div className="bg-line-strong h-16 animate-pulse rounded-lg" />
      </div>
    </div>
  );
}

export function CardError({ title, href }: { title: string; href: string }) {
  return (
    <Link href={href} className="bg-surface border-line rounded-card flex min-h-56 flex-col gap-2 border p-5">
      <p className="font-semibold">{title}</p>
      <p className="text-dead text-sm">CoinGecko didn&apos;t answer this time. Open the page to retry.</p>
    </Link>
  );
}
