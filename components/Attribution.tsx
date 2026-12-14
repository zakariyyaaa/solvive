// Wording and link follow CoinGecko's attribution guide; the UTM tag is the
// optional referral form it allows.
export const COINGECKO_URL =
  "https://www.coingecko.com?utm_source=solvive&utm_medium=referral";

export function CoinGeckoLink({ className = "" }: { className?: string }) {
  return (
    <a
      href={COINGECKO_URL}
      target="_blank"
      rel="noreferrer"
      className={`text-ink-secondary hover:text-accent transition-colors ${className}`}
    >
      CoinGecko
    </a>
  );
}

export function Attribution({ className = "" }: { className?: string }) {
  return (
    <span className={`text-ink-muted font-mono text-xs ${className}`}>
      Source: <CoinGeckoLink />
    </span>
  );
}
