import "server-only";
import { cacheLife } from "next/cache";
import {
  activeDexPools,
  dataSource,
  megafilterLaunches,
  tokenAddress,
  tokensByAddress,
  type DataSource,
  type Pool,
} from "./coingecko";
import { ALIVE_RULE, COHORT_DAYS, LAUNCHPADS, type Launchpad } from "./launchpads";
import { num, summarise, type CohortStat, type Sample } from "./survival";

export type LaunchpadReport = Launchpad & { cohorts: CohortStat[]; error?: string };

export type SurvivalReport = {
  source: DataSource;
  generatedAt: string;
  rule: typeof ALIVE_RULE;
  pagesPerCohort: number;
  launchpads: LaunchpadReport[];
};

const PAGES_PER_COHORT = 3;
// The public API allows ~30 calls a minute; two pages per launchpad keeps a cold
// preview report under a minute.
const PREVIEW_PAGES = 2;
const HOUR = 3_600_000;

async function inParallel<T, R>(items: T[], limit: number, fn: (item: T) => Promise<R>) {
  const out: R[] = new Array(items.length);
  let next = 0;
  await Promise.all(
    Array.from({ length: Math.min(limit, items.length) }, async () => {
      while (next < items.length) {
        const i = next++;
        out[i] = await fn(items[i]);
      }
    }),
  );
  return out;
}

async function launchPoolsByCohort(dex: string, source: DataSource, now: number) {
  const byCohort = new Map<number, Pool[]>();

  if (source === "coingecko") {
    const jobs = COHORT_DAYS.flatMap((days) =>
      Array.from({ length: PAGES_PER_COHORT }, (_, p) => ({ days, page: p + 1 })),
    );
    const pages = await inParallel(jobs, 6, ({ days, page }) =>
      megafilterLaunches(dex, days * 24, days * 24 + 24, page),
    );
    jobs.forEach(({ days }, i) => byCohort.set(days, [...(byCohort.get(days) ?? []), ...pages[i]]));
    return byCohort;
  }

  // Preview mode: the public API only lists the most active pools, so these
  // cohorts are survivors by construction. The UI says so wherever it is shown.
  const pools: Pool[] = [];
  for (let page = 1; page <= PREVIEW_PAGES; page++) pools.push(...(await activeDexPools(dex, page)));
  for (const pool of pools) {
    const ageHours = (now - Date.parse(pool.attributes.pool_created_at)) / HOUR;
    const days = COHORT_DAYS.find((d) => ageHours >= d * 24 && ageHours < d * 24 + 24);
    if (days) byCohort.set(days, [...(byCohort.get(days) ?? []), pool]);
  }
  return byCohort;
}

async function buildLaunchpad(lp: Launchpad, source: DataSource, now: number): Promise<LaunchpadReport> {
  try {
    const byCohort = await launchPoolsByCohort(lp.dex, source, now);
    const all = [...byCohort.values()].flat();
    const addresses = [...new Set(all.map((p) => tokenAddress(p.relationships.base_token.data.id)))];
    const { tokens } = await tokensByAddress(addresses);
    const tokenMap = new Map(tokens.map((t) => [t.attributes.address, t]));

    const cohorts = COHORT_DAYS.map((days) => {
      const seen = new Set<string>();
      const samples: Sample[] = [];
      for (const pool of byCohort.get(days) ?? []) {
        const address = tokenAddress(pool.relationships.base_token.data.id);
        if (seen.has(address)) continue;
        seen.add(address);
        const t = tokenMap.get(address)?.attributes;
        samples.push({
          address,
          symbol: t?.symbol ?? pool.attributes.name.split(" / ")[0],
          name: t?.name ?? pool.attributes.name,
          imageUrl: t?.image_url && t.image_url !== "missing.png" ? t.image_url : null,
          createdAt: pool.attributes.pool_created_at,
          // A graduated token's launchpad pool is drained; its liquidity lives in the
          // migration pool, which the token-level total already includes.
          liquidityUsd: Math.max(num(t?.total_reserve_in_usd), num(pool.attributes.reserve_in_usd)),
          volume24hUsd: Math.max(num(t?.volume_usd.h24), num(pool.attributes.volume_usd.h24)),
          fdvUsd: num(t?.fdv_usd ?? pool.attributes.fdv_usd),
          graduated: t?.launchpad_details ? t.launchpad_details.completed : null,
        });
      }
      return summarise(days, samples);
    });
    return { ...lp, cohorts };
  } catch (e) {
    return { ...lp, cohorts: [], error: e instanceof Error ? e.message : String(e) };
  }
}

export async function getSurvivalReport(): Promise<SurvivalReport> {
  "use cache";

  const source = dataSource();
  const now = Date.now();
  const launchpads = await inParallel(LAUNCHPADS, source === "coingecko" ? 5 : 1, (lp) =>
    buildLaunchpad(lp, source, now),
  );
  // A report with a failed launchpad (usually a rate limit) is retried within
  // minutes instead of being served for the full hour.
  if (launchpads.some((l) => l.error)) cacheLife("minutes");
  else cacheLife("hours");
  return {
    source,
    generatedAt: new Date(now).toISOString(),
    rule: ALIVE_RULE,
    pagesPerCohort: PAGES_PER_COHORT,
    launchpads,
  };
}
