export function Logo({
  src,
  label,
  className = "size-6",
}: {
  src?: string | null;
  label: string;
  className?: string;
}) {
  if (!src)
    return (
      <span
        className={`bg-surface-pill text-ink-secondary flex shrink-0 items-center justify-center font-mono text-xs ${className}`}
      >
        {label.slice(0, 1).toUpperCase()}
      </span>
    );
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt=""
      className={`bg-surface-pill shrink-0 object-cover ${className}`}
    />
  );
}
