// The Solvive mark: a pixel S on a 6×8 grid, drawn in currentColor.
export const MARK_CELLS = [
  "XX..XX",
  "XX..XX",
  "XXX...",
  ".XXX..",
  "..XXX.",
  "...XXX",
  "XX..XX",
  "XX..XX",
].flatMap((row, y) =>
  [...row].flatMap((c, x) => (c === "X" ? [[x, y] as const] : [])),
);

export function BrandMark({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 6 8"
      fill="currentColor"
      shapeRendering="crispEdges"
      aria-hidden
      className={className}
    >
      {MARK_CELLS.map(([x, y]) => (
        <rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" />
      ))}
    </svg>
  );
}
