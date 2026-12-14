export function pct(rate: number) {
  if (rate === 0) return "0%";
  if (rate < 0.01) return "<1%";
  return `${(rate * 100).toFixed(rate < 0.1 ? 1 : 0)}%`;
}

const compactUsd = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  notation: "compact",
  maximumFractionDigits: 1,
});

export const usd = (n: number) => compactUsd.format(n);

export const signedUsd = (n: number) =>
  `${n > 0 ? "+" : n < 0 ? "-" : ""}${usd(Math.abs(n))}`;

export function age(iso: string | null, now: number) {
  if (!iso) return "unknown age";
  const days = Math.floor((now - Date.parse(iso)) / 86_400_000);
  if (days < 1) return "under a day";
  return `${days} day${days === 1 ? "" : "s"}`;
}

export function signedPct(n: number, digits = 1) {
  // Round first, so -0.3 at zero digits reads "0%", not "-0%".
  const v = Number(n.toFixed(digits)) || 0;
  return `${v > 0 ? "+" : ""}${v.toFixed(digits)}%`;
}

const compactNum = new Intl.NumberFormat("en-US", {
  notation: "compact",
  maximumFractionDigits: 2,
});
export const compact = (n: number) => compactNum.format(n);

export const shortDate = (t: number) =>
  new Date(t).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
