import type { ReactNode } from "react";
import Link from "next/link";
import { ShareButton } from "./ShareButton";
import { Maximize2, type LucideIcon } from "lucide-react";

export function CardIcon({ icon: Icon }: { icon: LucideIcon }) {
  return (
    <span className="bg-accent text-ink-inverse flex size-8 shrink-0 items-center justify-center">
      <Icon size={16} aria-hidden />
    </span>
  );
}

export function CardTitle({
  title,
  subtitle,
  icon,
  action,
}: {
  title: string;
  subtitle?: string;
  icon?: LucideIcon;
  action?: ReactNode;
}) {
  return (
    <div className="flex items-start justify-between gap-3">
      <div className="flex min-w-0 items-center gap-3">
        {icon && <CardIcon icon={icon} />}
        <div className="min-w-0">
          <p className="text-ink-secondary truncate text-sm tracking-wider uppercase">
            {title}
          </p>
          {subtitle && (
            <p className="text-ink-muted truncate text-xs">{subtitle}</p>
          )}
        </div>
      </div>
      {action}
    </div>
  );
}

export function IndicatorCard({
  href,
  shareAs,
  subtitle,
  title,
  value,
  insight,
  children,
  className = "",
}: {
  href?: string;
  // A /s/ share card (lib/shareCards), for cards whose own page can't carry
  // this card's preview image.
  shareAs?: string;
  subtitle: string;
  title: string;
  value: ReactNode;
  insight: ReactNode;
  children?: ReactNode;
  className?: string;
}) {
  const sharePath = shareAs ? `/s/${shareAs}` : href;
  const frame =
    "group bg-surface border-line flex flex-col border p-1.5 transition-colors";
  const body = (
    <>
      <div className="px-3.5 pt-3 pb-3">
        <CardTitle
          title={title}
          subtitle={subtitle}
          action={
            href ? (
              <Maximize2
                size={16}
                className="text-ink-muted group-hover:text-accent shrink-0 transition-colors"
              />
            ) : (
              <ShareButton text={`${title} on Solvive`} path={sharePath} />
            )
          }
        />
      </div>
      <div className="bg-surface-sunken border-line-strong border-hairline flex flex-1 flex-col gap-4 p-5">
        <p className="font-mono text-3xl font-semibold tracking-tight">
          {value}
        </p>
        {children && (
          // Charts sit in the middle of whatever height the row gives the card.
          <div className="flex flex-1 flex-col justify-center">{children}</div>
        )}
        <p className="text-ink-muted text-sm">{insight}</p>
      </div>
    </>
  );
  const share = <ShareButton text={`${title} on Solvive`} path={sharePath} />;
  // A button can't sit inside a link, so on linked cards the share button is a
  // sibling laid over the header, left of the arrow.
  return href ? (
    <div className={`relative flex flex-col ${className}`}>
      <Link href={href} className={`${frame} hover:border-line-strong flex-1`}>
        {body}
      </Link>
      <div className="absolute top-5 right-12 z-10">{share}</div>
    </div>
  ) : (
    <section className={`${frame} ${className}`}>{body}</section>
  );
}

export function CardFallback({ title }: { title: string }) {
  return (
    <div
      data-fallback
      className="bg-surface border-line flex min-h-64 flex-col border p-1.5"
    >
      <div className="px-3.5 pt-3 pb-3">
        <CardTitle title={title} />
      </div>
      <div className="bg-surface-sunken border-line-strong border-hairline flex flex-1 flex-col gap-4 p-5">
        <div className="bg-line-strong h-8 w-24 animate-pulse" />
        <div className="bg-line-strong h-16 animate-pulse" />
      </div>
    </div>
  );
}

export function CardError({ title, href }: { title: string; href: string }) {
  return (
    <Link
      href={href}
      className="bg-surface border-line flex min-h-56 flex-col gap-3 border p-6"
    >
      <CardTitle title={title} />
      <p className="text-dead text-sm">
        CoinGecko didn&apos;t answer this time. Open the page to retry.
      </p>
    </Link>
  );
}
