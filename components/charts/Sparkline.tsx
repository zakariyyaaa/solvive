export function Sparkline({ values, colour = "accent", height = 48 }: { values: number[]; colour?: string; height?: number }) {
  if (values.length < 2) return null;
  const w = 200;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const y = (v: number) => height - 4 - ((v - min) / (max - min || 1)) * (height - 8);
  const pts = values.map((v, i) => `${(i / (values.length - 1)) * w},${y(v)}`).join(" ");
  return (
    <svg viewBox={`0 0 ${w} ${height}`} preserveAspectRatio="none" className="h-12 w-full" aria-hidden>
      <polyline points={pts} fill="none" stroke={`var(--color-${colour})`} strokeWidth={2} vectorEffect="non-scaling-stroke" />
    </svg>
  );
}
