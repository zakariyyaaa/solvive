import type React from "react";

export function Sparkline({
  values,
  colour = "accent",
  height = 48,
  className = "h-12 w-full",
  marker,
}: {
  values: number[];
  colour?: string;
  height?: number;
  className?: string;
  // Colour token for a dot on the last point.
  marker?: string;
}) {
  if (values.length < 2) return null;
  const w = 200;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const y = (v: number) =>
    height - 4 - ((v - min) / (max - min || 1)) * (height - 8);
  const pts = values
    .map((v, i) => `${(i / (values.length - 1)) * w},${y(v)}`)
    .join(" ");
  const last = values.length - 1;
  return (
    <span className="relative block">
      <svg
        viewBox={`0 0 ${w} ${height}`}
        preserveAspectRatio="none"
        className={className}
        aria-hidden
      >
        <polyline
          points={pts}
          fill="none"
          stroke={`var(--color-${colour})`}
          strokeWidth={2}
          vectorEffect="non-scaling-stroke"
        />
      </svg>
      {marker && (
        <span
          className="absolute size-2 -translate-x-1/2 -translate-y-1/2 rounded-full"
          style={{
            left: "100%",
            top: `${(y(values[last]) / height) * 100}%`,
            background: `var(--color-${marker})`,
          }}
          aria-hidden
        />
      )}
    </span>
  );
}
