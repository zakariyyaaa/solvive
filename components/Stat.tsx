import type { ReactNode } from "react";

export function Stat({
  label,
  size = "lg",
  children,
}: {
  label: string;
  size?: "sm" | "lg";
  children: ReactNode;
}) {
  return (
    <div
      className={`bg-surface border-line flex min-w-0 flex-col border ${size === "lg" ? "gap-2 p-3" : "gap-1.5 p-2.5"}`}
    >
      <span className="text-ink-muted truncate text-xs tracking-wider uppercase">
        {label}
      </span>
      <span
        className={`font-mono leading-none font-semibold whitespace-nowrap ${size === "lg" ? "text-2xl" : "text-sm"}`}
      >
        {children}
      </span>
    </div>
  );
}
