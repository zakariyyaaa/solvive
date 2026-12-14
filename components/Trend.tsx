import type { ReactNode } from "react";

// A drawn triangle, not the ▲ glyph: the glyph's size and baseline change with the
// font, so it never lined up with the number beside it.
export function TrendArrow({ up }: { up: boolean }) {
  return (
    <svg
      viewBox="0 0 10 8"
      // Scales with small text but stops growing beside big figures.
      style={{ width: "min(0.8em, 0.75rem)", height: "min(0.65em, 0.6rem)" }}
      fill="currentColor"
      className="shrink-0"
      aria-hidden
    >
      <path d={up ? "M5 0 10 8H0Z" : "M5 8 0 0h10Z"} />
    </svg>
  );
}

export function Trend({
  up,
  children,
  className = "",
}: {
  up: boolean;
  children: ReactNode;
  className?: string;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 ${up ? "text-alive" : "text-dead"} ${className}`}
    >
      <TrendArrow up={up} />
      {children}
    </span>
  );
}
