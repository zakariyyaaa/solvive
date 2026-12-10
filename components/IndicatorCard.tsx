import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { Eyebrow } from "./Card";

export function IndicatorCard({
  href,
  group,
  title,
  value,
  insight,
  children,
}: {
  href: string;
  group: string;
  title: string;
  value: ReactNode;
  insight: ReactNode;
  children?: ReactNode;
}) {
  return (
    <Link
      href={href}
      className="group bg-surface border-line rounded-card shadow-card hover:border-accent flex flex-col gap-3 border p-5 transition-colors"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <Eyebrow>{group}</Eyebrow>
          <p className="mt-0.5 font-semibold">{title}</p>
        </div>
        <ArrowUpRight size={18} className="text-ink-muted group-hover:text-accent shrink-0 transition-colors" />
      </div>
      <p className="font-mono text-2xl font-semibold tracking-tight">{value}</p>
      {children && <div className="min-h-12">{children}</div>}
      <p className="text-ink-secondary mt-auto text-sm">{insight}</p>
    </Link>
  );
}

export function CardFallback({ title }: { title: string }) {
  return (
    <div className="bg-surface border-line rounded-card flex min-h-56 flex-col gap-3 border p-5">
      <p className="font-semibold">{title}</p>
      <div className="bg-surface-sunken h-8 w-24 animate-pulse rounded-lg" />
      <div className="bg-surface-sunken h-12 animate-pulse rounded-lg" />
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
