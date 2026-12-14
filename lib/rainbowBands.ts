export const BANDS = [
  { label: "Deep value", colour: "band-1" },
  { label: "Cheap", colour: "band-2" },
  { label: "Below trend", colour: "band-3" },
  { label: "On trend", colour: "band-4" },
  { label: "Above trend", colour: "band-5" },
  { label: "Expensive", colour: "band-6" },
  { label: "Overheated", colour: "band-7" },
] as const;

// Band edges in standard deviations of the log-price residual around the trend.
export const BAND_EDGES = [-1.5, -0.9, -0.3, 0.3, 0.9, 1.5];

export function bandFor(z: number) {
  const i = BAND_EDGES.findIndex((e) => z < e);
  return i === -1 ? BAND_EDGES.length : i;
}
