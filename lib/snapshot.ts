import "server-only";
import { after } from "next/server";
import { redisConfig } from "./levels";

type Redis = { url: string; token: string };
type Saved<T> = { at: number; value: T };

export async function command<T>(redis: Redis, ...args: (string | number)[]) {
  const res = await fetch(redis.url, {
    method: "POST",
    headers: { Authorization: `Bearer ${redis.token}` },
    body: JSON.stringify(args),
    cache: "no-store",
  });
  const body = (await res.json()) as { result?: T; error?: string };
  if (!res.ok || body.error)
    throw new Error(body.error ?? `Redis ${res.status}`);
  return body.result as T;
}

// Some metrics take ~120 CoinGecko calls to build, which is too slow and too
// close to the rate limit for a visitor to wait on. Redis keeps the last good
// result for every instance, region and deployment; once it is older than
// maxAgeMs it is still served at once, and a fresh one is built after the
// response, by one request at a time.
export async function snapshot<T>(
  name: string,
  maxAgeMs: number,
  build: () => Promise<T>,
): Promise<T> {
  const redis = redisConfig();
  if (!redis) return build();
  const key = `solvive:snapshot:${name}`;
  const lock = `${key}:building`;

  const rebuild = async () => {
    const value = await build();
    await command(redis, "SET", key, JSON.stringify({ at: Date.now(), value }));
    return value;
  };

  const claim = () =>
    command(redis, "SET", lock, 1, "NX", "EX", 600)
      .then((r) => r === "OK")
      .catch(() => false);
  const release = () => command(redis, "DEL", lock).catch(() => null);

  const raw = await command<string | null>(redis, "GET", key).catch(() => null);
  // With nothing saved yet, one request builds it; the others don't pile on.
  if (!raw) {
    if (!(await claim())) throw new Error(`snapshot ${name} is being built`);
    return rebuild().finally(release);
  }

  const saved = JSON.parse(raw) as Saved<T>;
  if (Date.now() - saved.at > maxAgeMs) {
    if (await claim())
      after(() =>
        rebuild()
          .catch((e) =>
            console.error(
              `snapshot ${name} rebuild failed:`,
              e instanceof Error ? e.message : e,
            ),
          )
          .finally(release),
      );
  }
  return saved.value;
}
