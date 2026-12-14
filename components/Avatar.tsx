const TONES = [
  "text-series-1",
  "text-series-2",
  "text-series-3",
  "text-series-4",
  "text-series-5",
  "text-series-6",
  "text-series-7",
];

// FNV-1a: a stable 32-bit hash, so a wallet always draws the same face.
function hash(s: string) {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h;
}

// A default profile picture: a mirrored 5×5 pixel sprite drawn from the address.
export function Avatar({
  address,
  className = "size-7",
}: {
  address: string;
  className?: string;
}) {
  const h = hash(address);
  const cells: [number, number][] = [];
  for (let row = 0; row < 5; row++)
    for (let col = 0; col < 3; col++)
      if ((h >>> (row * 3 + col)) & 1) {
        cells.push([col, row]);
        if (col < 2) cells.push([4 - col, row]);
      }
  return (
    <svg
      viewBox="-1 -1 7 7"
      shapeRendering="crispEdges"
      aria-hidden
      className={`shrink-0 ${TONES[(h >>> 16) % TONES.length]} ${className}`}
    >
      <rect
        x="-1"
        y="-1"
        width="7"
        height="7"
        fill="currentColor"
        opacity="0.15"
      />
      {cells.map(([x, y]) => (
        <rect
          key={`${x}-${y}`}
          x={x}
          y={y}
          width="1"
          height="1"
          fill="currentColor"
        />
      ))}
    </svg>
  );
}
