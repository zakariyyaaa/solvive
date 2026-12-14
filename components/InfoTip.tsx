import { Info } from "lucide-react";
import type { ReactNode } from "react";

// Methodology and caveats live here, not in the card body (see AGENTS.md).
export function InfoTip({ children }: { children: ReactNode }) {
  return (
    <span className="group/tip relative">
      <button
        type="button"
        aria-label="How this is measured"
        className="text-ink-muted hover:text-ink focus-visible:text-ink focus-visible:outline-accent flex size-6 items-center justify-center focus:outline-none focus-visible:outline-1"
      >
        <Info size={14} aria-hidden />
      </button>
      <span
        role="tooltip"
        className="bg-surface-pill border-line-strong text-ink-secondary invisible absolute top-full right-0 z-20 mt-2 w-72 border p-3 text-xs leading-relaxed opacity-0 transition-opacity group-focus-within/tip:visible group-focus-within/tip:opacity-100 group-hover/tip:visible group-hover/tip:opacity-100"
      >
        {children}
      </span>
    </span>
  );
}
