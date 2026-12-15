import Image, { type StaticImageData } from "next/image";
import bush from "@/public/bg-bush.webp";
import { InfoTip } from "./InfoTip";
import { ShareButton } from "./ShareButton";
import { Stat } from "./Stat";
import { Logo } from "./Logo";
import { Suspense, type ReactNode } from "react";
import Link from "next/link";
import {
  Activity,
  ArrowLeftRight,
  BadgeCheck,
  Radar,
  ChevronRight,
  BarChart3,
  Route,
  Target,
  Trophy,
  Layers,
  Rocket,
  type LucideIcon,
} from "lucide-react";
import type { JourneyWindow, Odds, Survivor, Venue } from "@/lib/metrics/odds";
import { WindowTabs } from "./WindowTabs";
import { VolumeBars } from "./charts/DailyBars";
import { Sparkline } from "./charts/Sparkline";
import { ExpandableTable } from "./ExpandableTable";
import { TopWallets } from "./TopWallets";
import { Trend } from "./Trend";
import { CardTitle } from "./IndicatorCard";
import { shortDate, usd } from "@/lib/format";
import { Reveal } from "@/components/Reveal";

const whole = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });
const twoSig = new Intl.NumberFormat("en-US", { maximumSignificantDigits: 2 });

function share(part: number, total: number) {
  if (!total || !part) return "none";
  const r = part / total;
  return r >= 0.01
    ? `${(r * 100).toFixed(1)}%`
    : `1 in ${twoSig.format(total / part)}`;
}

type Face = { src: string | null; label: string; href?: string };

function LogoStack({ faces }: { faces: Face[] }) {
  if (!faces.length) return null;
  return (
    <span className="flex flex-wrap gap-1">
      {faces.slice(0, 12).map((f, i) =>
        f.href ? (
          <Link
            key={`${f.label}-${i}`}
            href={f.href}
            title={`${f.label}: open details`}
            className="border-line-strong hover:border-accent border transition-[transform,border-color] hover:z-10 hover:scale-125"
          >
            <Logo src={f.src} label={f.label} className="size-5" />
          </Link>
        ) : (
          <span
            key={`${f.label}-${i}`}
            title={f.label}
            className="border-line-strong border"
          >
            <Logo src={f.src} label={f.label} className="size-5" />
          </span>
        ),
      )}
    </span>
  );
}

function Panel({
  title,
  sub,
  icon,
  info,
  art,
  shareAs,
  className = "",
  children,
}: {
  title: string;
  shareAs: string;
  sub?: string;
  icon?: LucideIcon;
  info?: ReactNode;
  art?: StaticImageData;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section
      className={`bg-surface border-line flex min-w-0 flex-col border p-1.5 ${className}`}
    >
      <div className="px-3.5 pt-3 pb-3">
        <CardTitle
          title={title}
          subtitle={sub}
          icon={icon}
          action={
            <span className="flex items-center gap-3">
              <ShareButton
                text={`${title} on Solvive`}
                path={`/s/${shareAs}`}
              />
              {info && <InfoTip>{info}</InfoTip>}
            </span>
          }
        />
      </div>
      <div className="bg-surface-sunken border-line-strong border-hairline relative isolate flex flex-1 flex-col gap-5 overflow-hidden p-5">
        {art && (
          <>
            <Image
              src={art}
              alt=""
              aria-hidden
              className="pointer-events-none absolute bottom-0 left-0 -z-10 w-1/4 -scale-x-100 opacity-70"
            />
            <Image
              src={art}
              alt=""
              aria-hidden
              className="pointer-events-none absolute right-0 bottom-0 -z-10 w-1/4 opacity-70"
            />
          </>
        )}
        {children}
      </div>
    </section>
  );
}

const cohortDay = (odds: Odds) =>
  shortDate(odds.cohortStart).replace(/, \d{4}$/, "");

// Both lists show the same number of rows, so the two cards end level.
const ROWS = 5;

function GraduateRow({ s, rank }: { s: Survivor; rank: number }) {
  const up = s.change24h >= 0;
  return (
    <tr className="group/row hover:bg-surface-pill transition-colors">
      <td className="text-ink-muted py-2.5 pr-2 font-mono text-xs">{rank}</td>
      <td className="overflow-hidden py-2.5 pr-3">
        <a
          href={`https://www.geckoterminal.com/solana/pools/${s.pool}`}
          target="_blank"
          rel="noreferrer"
          className="flex min-w-0 items-center gap-3"
        >
          <Logo src={s.image} label={s.symbol} className="size-7" />
          <span className="min-w-0">
            <span className="group-hover/row:text-accent block truncate text-sm font-semibold transition-colors">
              {s.symbol}
            </span>
            <span className="text-ink-muted block truncate text-xs">
              {s.name}
            </span>
          </span>
        </a>
      </td>
      <td className="py-2.5 pr-3 text-right font-mono text-sm">
        {usd(s.fdvUsd)}
      </td>
      <td className="hidden py-2.5 pr-3 text-right font-mono text-sm sm:table-cell">
        {usd(s.volume24hUsd)}
      </td>
      <td className="py-2.5 pr-3 text-right font-mono text-sm whitespace-nowrap">
        <Trend up={up}>{Math.abs(s.change24h).toFixed(1)}%</Trend>
      </td>
      <td className="hidden w-24 py-2.5 pr-1 sm:table-cell">
        <Sparkline
          values={s.spark}
          colour={up ? "alive" : "dead"}
          height={24}
          className="h-6 w-20"
        />
      </td>
    </tr>
  );
}

function BestGraduates({ odds }: { odds: Odds }) {
  const top = odds.survivors.slice(0, ROWS);
  const rest = odds.survivors.slice(ROWS);
  const head = (
    <thead>
      <tr className="text-ink-muted border-line border-b text-left text-xs">
        <th className="w-6 pb-2 font-normal">#</th>
        <th className="pb-2 font-normal">Token</th>
        <th className="w-18 pb-2 pr-3 text-right font-normal">FDV</th>
        <th className="hidden w-20 pb-2 pr-3 text-right font-normal sm:table-cell">
          Vol 24h
        </th>
        <th className="w-22 pb-2 pr-3 text-right font-normal">24h</th>
        <th className="hidden w-24 pb-2 font-normal sm:table-cell">
          <span className="sr-only">Last 24 hours</span>
        </th>
      </tr>
    </thead>
  );
  return (
    <Panel
      title={`Best of ${cohortDay(odds)}'s graduates`}
      shareAs="best-graduates"
      icon={Trophy}
      sub="Alive 4D+ by FDV"
    >
      {top.length ? (
        <ExpandableTable
          locked
          head={head}
          total={odds.survivors.length}
          rows={top.map((s, i) => (
            <GraduateRow key={s.pool} s={s} rank={i + 1} />
          ))}
          more={
            rest.length
              ? rest.map((s, i) => (
                  <GraduateRow key={s.pool} s={s} rank={i + ROWS + 1} />
                ))
              : null
          }
        />
      ) : (
        <p className="text-ink-muted text-sm">
          Nothing from this day is still trading.
        </p>
      )}
    </Panel>
  );
}

const FACES = 10;

// The few that did make it, so the odds have faces.
function MadeIt({ odds }: { odds: Odds }) {
  if (!odds.listings.length) return null;
  const more = odds.listingCount - Math.min(FACES, odds.listings.length);
  return (
    <div className="flex flex-col gap-2">
      <span className="text-ink-muted text-xs tracking-wider uppercase">
        Listed, {odds.listingDays}D
      </span>
      <ul className="flex flex-wrap gap-1.5">
        {odds.listings.slice(0, FACES).map((l) => (
          <li key={l.id}>
            <Link
              href={`/token/${l.id}`}
              title={`${l.name} (${l.symbol})`}
              className="hover:outline-accent block outline-1 outline-transparent transition-colors"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={l.image}
                alt={l.symbol}
                className="bg-surface-pill size-9 object-cover"
              />
            </Link>
          </li>
        ))}
        {more > 0 && (
          <li className="bg-surface-pill text-ink-secondary flex size-9 items-center justify-center font-mono text-xs">
            +{Math.min(more, 99)}
          </li>
        )}
      </ul>
    </div>
  );
}

// What a listing is worth once it happens, from the same /coins/markets call.
function AfterListingStats({ odds }: { odds: Odds }) {
  const { medianMcapUsd, medianFromAthPct, medianVolumeUsd, up24h, sampled } =
    odds.afterListing;
  return (
    <div className="flex flex-col gap-2">
      <span className="text-ink-muted flex items-center gap-1.5 text-xs tracking-wider uppercase">
        <BadgeCheck size={12} className="text-accent" aria-hidden />
        After listing, median
      </span>
      <div className="grid grid-cols-2 gap-2">
        <Stat label="Mcap">
          {medianMcapUsd == null ? "–" : usd(medianMcapUsd)}
        </Stat>
        <Stat label="From ATH">
          {medianFromAthPct == null ? (
            "–"
          ) : (
            <Trend up={medianFromAthPct >= 0}>
              {Math.abs(medianFromAthPct).toFixed(0)}%
            </Trend>
          )}
        </Stat>
        <Stat label="Vol 24H">
          {medianVolumeUsd == null ? "–" : usd(medianVolumeUsd)}
        </Stat>
        <Stat label="Up 24H">
          {up24h}
          <span className="text-ink-muted text-base">/{sampled}</span>
        </Stat>
      </div>
    </div>
  );
}

function Headline({ odds }: { odds: Odds }) {
  return (
    <Panel
      art={bush}
      title="Launch to listing"
      shareAs="launch-to-listing"
      icon={Target}
      sub="pump.fun → CoinGecko"
      info={
        <>
          pump.fun launches per day, divided by pump.fun tokens CoinGecko lists
          per day ({odds.listingDays}-day average). &ldquo;After listing&rdquo;
          is the median across those {odds.listingCount} listings today.
        </>
      }
    >
      <div className="flex flex-1 flex-col gap-5 sm:flex-row sm:gap-8">
        <div className="flex shrink-0 flex-col gap-4">
          <p className="flex flex-wrap items-baseline gap-x-3 gap-y-1.5">
            <span className="text-accent font-mono text-6xl leading-none font-semibold tracking-tighter tabular-nums">
              {twoSig.format(odds.oneIn)}
            </span>
            <span className="text-ink-secondary text-sm whitespace-nowrap">
              launches per listing
            </span>
          </p>
          <MadeIt odds={odds} />
        </div>
        <div className="flex flex-1 flex-col gap-3">
          <AfterListingStats odds={odds} />
        </div>
      </div>
    </Panel>
  );
}

function Volume({ venue }: { venue: Venue | null }) {
  return (
    <Panel
      title="PumpSwap volume"
      shareAs="pumpswap-volume"
      icon={BarChart3}
      sub="Graduates, 24H"
      info={
        <>
          Each bar is PumpSwap&rsquo;s rolling 24h volume at that moment, from
          CoinGecko&rsquo;s 10-minute exchange volume chart.
        </>
      }
    >
      {venue ? (
        <VolumeBars live={venue.volume24hUsd} rolling={venue.rolling} />
      ) : (
        <p className="text-ink-muted text-sm">Unavailable right now.</p>
      )}
    </Panel>
  );
}

type Step = {
  icon: LucideIcon;
  count: number;
  value: string;
  label: string;
  conversion?: string;
  estimate?: string;
  faces: Face[];
};

function windowSteps(odds: Odds, w: JourneyWindow): Step[] {
  const faces = (
    list: { image: string | null; symbol: string; href?: string }[],
  ) => list.map((s) => ({ src: s.image, label: s.symbol, href: s.href }));
  const estimate = w.estimatedDays
    ? `${w.estimatedDays} of ${w.days} days estimated from the saved days' average`
    : undefined;
  return [
    {
      icon: Rocket,
      count: w.launched,
      value: whole.format(w.launched),
      label: "Launched",
      estimate,
      faces: faces(odds.launchFaces),
    },
    {
      icon: ArrowLeftRight,
      count: w.graduated,
      value: whole.format(w.graduated),
      label: "Graduated",
      conversion: share(w.graduated, w.launched),
      estimate,
      faces: faces(odds.graduateFaces),
    },
    {
      icon: Activity,
      count: w.alive,
      value: whole.format(w.alive),
      label: "Alive 4D+",
      conversion: share(w.alive, w.graduated),
      faces: faces(w.aliveFaces),
    },
    {
      icon: Layers,
      count: w.big,
      value: whole.format(w.big),
      label: `Worth ${usd(odds.bigFdvUsd)}+`,
      conversion: share(w.big, w.alive),
      faces: faces(w.bigFaces),
    },
    {
      icon: BadgeCheck,
      count: w.listed,
      value: whole.format(w.listed),
      label: "Listed on CoinGecko",
      conversion: `last ${w.listedDays}D`,
      faces: faces(w.listingFaces),
    },
  ];
}

const withImage = (list: Survivor[]) =>
  list.flatMap((s) => (s.image ? [{ image: s.image, symbol: s.symbol }] : []));

// Before the first journey snapshot exists, the funnel shows the single cohort day.
function legacySteps(odds: Odds): Step[] {
  return windowSteps(odds, {
    days: 1,
    from: odds.cohortStart,
    launched: odds.launched,
    graduated: odds.graduated,
    alive: odds.alive,
    big: odds.big,
    listed: odds.listingCount,
    listedDays: odds.listingDays,
    estimatedDays: 0,
    aliveFaces: withImage(
      odds.survivors.filter((s) => s.fdvUsd < odds.bigFdvUsd),
    ),
    bigFaces: withImage(
      odds.survivors.filter((s) => s.fdvUsd >= odds.bigFdvUsd),
    ),
    listingFaces: odds.listings.map((l) => ({
      image: l.image,
      symbol: l.symbol,
      href: `/token/${l.id}`,
    })),
  });
}

function Steps({ steps }: { steps: Step[] }) {
  const last = steps.length - 1;
  // Log scale: on a linear one every step after the first would be invisible.
  const top = steps[0].count;
  const scale = (n: number) =>
    Math.max(Math.log10(n + 1) / Math.log10(top + 1), 0.04) * 100;
  return (
    <ol
      aria-label="pump.fun funnel"
      className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-5 lg:gap-0"
    >
      {steps.map((s, i) => {
        const end = i === last;
        return (
          <li
            key={s.label}
            className="border-line flex flex-col gap-4 lg:border-l lg:px-5 lg:first:border-l-0 lg:first:pl-0 lg:last:pr-0"
          >
            <div className="flex items-center justify-between">
              <span className="bg-accent/15 text-accent flex size-9 items-center justify-center rounded-full">
                <s.icon size={16} aria-hidden />
              </span>
              {s.conversion && (
                <span className="bg-surface-pill text-ink-secondary flex items-center gap-1 px-1.5 py-0.5 font-mono text-xs whitespace-nowrap">
                  <ChevronRight size={10} aria-hidden />
                  {s.conversion}
                </span>
              )}
            </div>
            <div className="flex flex-col gap-1">
              <span className="flex items-baseline gap-2">
                <span
                  className={`font-mono text-3xl leading-none font-semibold tabular-nums ${end ? "text-accent" : ""}`}
                >
                  {s.value}
                </span>
                {s.estimate && (
                  <span
                    className="text-ink-muted cursor-help font-mono text-xs"
                    title={s.estimate}
                  >
                    est.
                  </span>
                )}
              </span>
              <span className="text-ink-secondary text-sm">{s.label}</span>
            </div>
            <span className="bg-surface-pill block h-1.5">
              <span
                className="anim-wipe bg-accent block h-full transition-[width] duration-500"
                style={
                  {
                    width: `${scale(s.count)}%`,
                    "--i": i,
                  } as React.CSSProperties
                }
              />
            </span>
            <span className="flex min-h-5 lg:mt-auto">
              <LogoStack faces={s.faces} />
            </span>
          </li>
        );
      })}
    </ol>
  );
}

const dayLabel = (t: number) => shortDate(t).replace(/, \d{4}$/, "");

function Funnel({ odds }: { odds: Odds }) {
  const windows = odds.journey;
  return (
    <Panel
      title="The journey"
      shareAs="the-journey"
      icon={Route}
      sub="pump.fun launches, 4D+ old"
      info={
        <>
          Each window is whole UTC launch days, the newest at least four days
          old. Alive: {usd(odds.rule.minLiquidityUsd)}+ liquidity and{" "}
          {usd(odds.rule.minVolume24hUsd)}+ traded in 24h. Launches and
          graduations are sampled across each day; a day not yet saved takes the
          average of the saved ones and is marked est. Listings count the most
          recent days, so the last step is a different cohort. Bars use a log
          scale.
        </>
      }
    >
      {windows?.length ? (
        <WindowTabs
          label="Cohort window"
          options={windows.map((w) => `${w.days}D`)}
          notes={windows.map((w) =>
            w.days === 1
              ? `Cohort ${dayLabel(w.from)}`
              : `Cohort ${dayLabel(w.from)} to ${dayLabel(odds.cohortStart)}`,
          )}
        >
          {windows.map((w) => (
            <Steps key={w.days} steps={windowSteps(odds, w)} />
          ))}
        </WindowTabs>
      ) : (
        <>
          <p className="text-ink-secondary font-mono text-xs">
            Cohort {dayLabel(odds.cohortStart)}
          </p>
          <Steps steps={legacySteps(odds)} />
        </>
      )}
    </Panel>
  );
}

export function OddsSection({ odds }: { odds: Odds }) {
  return (
    <div className="tiles grid grid-cols-1 md:col-span-2 xl:col-span-3">
      <div className="tiles grid grid-cols-1 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <Headline odds={odds} />
        <Volume venue={odds.pumpswap} />
      </div>
      <Funnel odds={odds} />
      <div className="tiles grid grid-cols-1 lg:grid-cols-2">
        <BestGraduates odds={odds} />
        <Panel
          title="Wallet Tracker"
          shareAs="wallet-tracker"
          icon={Radar}
          sub="Top realized PnL, 7D"
          info="Wallets with the most realized profit (sold, not paper gains) on the 10 busiest PumpSwap tokens born this week, from CoinGecko's top-traders and wallet APIs. Holds are each wallet's largest balances now."
        >
          <Suspense
            fallback={
              <p className="text-ink-muted py-8 text-center font-mono text-xs">
                Loading wallets…
              </p>
            }
          >
            <Reveal>
              <TopWallets />
            </Reveal>
          </Suspense>
        </Panel>
      </div>
    </div>
  );
}
