export function ShareBar({
  parts,
}: {
  parts: { key: string; share: number; colour: string; label: string }[];
}) {
  return (
    <div>
      <div className="blocks flex h-3 w-full">
        {parts.map((p) => (
          <span
            key={p.key}
            title={`${p.label}: ${(p.share * 100).toFixed(1)}%`}
            style={{
              width: `${p.share * 100}%`,
              background: `var(--color-${p.colour})`,
            }}
          />
        ))}
      </div>
      <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-xs">
        {parts.map((p) => (
          <li
            key={p.key}
            className="text-ink-secondary flex items-center gap-1.5"
          >
            <span
              className="size-2"
              style={{ background: `var(--color-${p.colour})` }}
            />
            {p.label}{" "}
            <span className="text-ink font-mono font-medium">
              {(p.share * 100).toFixed(1)}%
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
