import type { ReactNode } from "react";

export function Card({
  children,
  className = "",
  id,
}: {
  children: ReactNode;
  className?: string;
  id?: string;
}) {
  return (
    <section
      id={id}
      className={`bg-surface border-line rounded-card shadow-card scroll-mt-3 border p-3 ${className}`}
    >
      {children}
    </section>
  );
}

export function CardHeader({
  title,
  eyebrow,
  children,
}: {
  title: string;
  eyebrow?: string;
  children?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div>
        {eyebrow && <Eyebrow>{eyebrow}</Eyebrow>}
        <h2 className="text-ink-secondary mt-0.5 text-sm tracking-wider uppercase">
          {title}
        </h2>
      </div>
      {children}
    </div>
  );
}

export function Eyebrow({ children }: { children: ReactNode }) {
  return (
    <p className="text-ink-muted text-xs font-medium tracking-wide uppercase">
      {children}
    </p>
  );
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
  const index = Math.max(0, options.indexOf(value));
  // Equal-width columns let the highlight slide by whole steps without measuring the buttons.
  return (
    <div
      className="bg-page relative grid auto-cols-fr grid-flow-col p-1 text-sm"
      role="tablist"
      aria-label={label}
    >
      <span
        aria-hidden
        className="bg-line-strong absolute inset-y-1 left-1 transition-transform duration-300 ease-out motion-reduce:transition-none"
        style={{
          width: `calc((100% - 0.5rem) / ${options.length})`,
          transform: `translateX(${index * 100}%)`,
        }}
      />
      {options.map((o) => (
        <button
          key={o}
          role="tab"
          aria-selected={o === value}
          onClick={() => onChange(o)}
          className={`focus-visible:outline-accent relative px-3.5 py-1 font-mono transition-colors duration-300 focus:outline-none focus-visible:outline-1 ${
            o === value
              ? "text-ink font-medium"
              : "text-ink-secondary hover:text-ink"
          }`}
        >
          {format(o)}
        </button>
      ))}
    </div>
  );
}
