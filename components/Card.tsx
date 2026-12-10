import type { ReactNode } from "react";

export function Card({ children, className = "", id }: { children: ReactNode; className?: string; id?: string }) {
  return (
    <section id={id} className={`bg-surface border-line rounded-card shadow-card scroll-mt-5 border p-5 ${className}`}>
      {children}
    </section>
  );
}

export function CardHeader({ title, eyebrow, children }: { title: string; eyebrow?: string; children?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div>
        {eyebrow && <Eyebrow>{eyebrow}</Eyebrow>}
        <h2 className="mt-0.5 text-base font-semibold">{title}</h2>
      </div>
      {children}
    </div>
  );
}

export function Eyebrow({ children }: { children: ReactNode }) {
  return <p className="text-ink-muted text-xs font-medium tracking-wide uppercase">{children}</p>;
}

export function Segmented<T extends string | number>({
  options,
  value,
  onChange,
  label,
  format = String,
}: {
  options: readonly T[];
  value: T;
  onChange: (v: T) => void;
  label: string;
  format?: (v: T) => string;
}) {
  return (
    <div className="bg-surface-pill flex gap-1 rounded-full p-1 text-sm" role="tablist" aria-label={label}>
      {options.map((o) => (
        <button
          key={o}
          role="tab"
          aria-selected={o === value}
          onClick={() => onChange(o)}
          className={
            o === value
              ? "bg-line-strong text-ink rounded-full px-3.5 py-1 font-mono font-medium"
              : "text-ink-secondary hover:text-ink rounded-full px-3.5 py-1 font-mono"
          }
        >
          {format(o)}
        </button>
      ))}
    </div>
  );
}
