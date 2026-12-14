import type { SurvivalReport } from "@/lib/report";
import { usd } from "@/lib/format";
import { Card, Eyebrow } from "./Card";
import { COINGECKO_URL } from "@/components/Attribution";

export function Method({ report }: { report: SurvivalReport }) {
  return (
    <Card id="method">
      <div className="grid gap-6 md:grid-cols-3">
        <div>
          <Eyebrow>Method</Eyebrow>
          <h2 className="mt-1 text-lg font-semibold">
            How a launch is counted
          </h2>
        </div>
        <div className="text-ink-secondary flex flex-col gap-3 text-sm md:col-span-2">
          <p>
            For each launchpad and each cohort (launched 1, 2, 3, 5 and 7 days
            ago, a 24-hour window each), we take up to {report.samplePerCohort}{" "}
            launch pools from CoinGecko&apos;s onchain megafilter: the newest 20
            from each 4-hour slice of the window, so the sample spans the whole
            day. Each pool is one token launch.
          </p>
          <p>
            A token is <strong className="text-ink">alive</strong> if, today, it
            has at least {usd(report.rule.minLiquidityUsd)} of liquidity across
            its pools and {usd(report.rule.minVolume24hUsd)} of volume in the
            last 24 hours. Graduated tokens are judged on their migrated pools,
            so leaving the bonding curve does not count as dying. Bars show a
            95% Wilson interval, because a sample this size has real error.
          </p>
          <p>
            We stop at day 7 on purpose. CoinGecko&apos;s onchain listing drops
            dead pools after about a week, so an older cohort would only contain
            the tokens that survived, and its rate would be survivor bias.
            Cohorts thin out before then too (the sampled count is on every
            row), which makes the day 5 and 7 rates an upper bound.
          </p>
          <p className="text-ink-muted">
            Report built {new Date(report.generatedAt).toUTCString()} and cached
            for an hour. Data provided by{" "}
            <a
              href={COINGECKO_URL}
              target="_blank"
              rel="noreferrer"
              className="text-accent hover:underline"
            >
              CoinGecko
            </a>{" "}
            and{" "}
            <a
              href="https://www.geckoterminal.com"
              target="_blank"
              rel="noreferrer"
              className="text-accent hover:underline"
            >
              GeckoTerminal
            </a>
            .
          </p>
        </div>
      </div>
    </Card>
  );
}
