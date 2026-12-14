<picture>
  <source media="(prefers-color-scheme: dark)" srcset="brand/solvive-logo-dark.png">
  <img src="brand/solvive-logo-light.png" alt="Solvive" width="420">
</picture>

**Live: [solvive.fun](https://solvive.fun)**

**Who survives on Solana's long tail: how many launches survive, who profits, and where the money rotates, each number with
the sentence that explains it.**

Built for the CoinGecko × Superteam Long Tail hackathon, Analytics, Data & Media track. The whole project was built
from 11 December 2026.

| Page                      | The question it answers                                                                                                              |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| Overview · The odds       | Of every pump.fun launch, how many graduate, stay alive, reach $100k, and get listed on CoinGecko?                                   |
| Overview · Wallet Tracker | Which wallets took the most realized profit on this week's busiest new PumpSwap tokens, and what do they hold now?                   |
| Launchpad Survival        | How many tokens from pump.fun, LetsBonk, Bags, Meteora DBC and Raydium LaunchLab still have real liquidity 1 to 7 days after launch? |
| Memecoin Season           | Are the top 50 Solana memecoins beating SOL, or is SOL beating them?                                                                 |
| Narrative Rotation        | Which Solana narratives (AI, DePIN, RWA, DeFi, memes, payments) gained market-cap share this week?                                   |
| DEX Dominance             | Which DEX carries the volume in Solana's busiest pools?                                                                              |
| Funding & OI              | Are SOL perp longs paying shorts, and on which venues is the open interest?                                                          |
| SOL Treasuries            | Which public companies hold SOL, and how concentrated is it?                                                                         |
| Rainbow Chart             | Where does a coin trade against its own long-run log trend?                                                                          |
| Community                 | Which trending coins are on Solana?                                                                                                  |
| Your bag                  | For any Solana wallet: value, realized and unrealized PnL, a 30-day PnL calendar, and which of its launchpad tokens are still alive. |

Every metric links to its own page, ends with a method note, and has a share button. Shared links unfurl with a live
image of the number (see [Sharing and levels](#sharing-and-levels)).

## Run it

```bash
cp .env.example .env.local   # add your CoinGecko API key and a session secret
npm install
npm run dev                  # http://localhost:3000
```

| Variable                               | Needed for                                                                                    |
| -------------------------------------- | --------------------------------------------------------------------------------------------- |
| `COINGECKO_API_KEY`                    | Everything. Analyst plan or above: the megafilter, top-traders and wallet endpoints need it.  |
| `SESSION_SECRET`                       | Wallet sign-in. Any long random string: `openssl rand -hex 32`.                               |
| `SOLANA_RPC_URL`                       | Optional. Any Solana mainnet RPC; defaults to the public endpoint.                            |
| `NEXT_PUBLIC_SITE_URL`                 | Optional. Public URL for share images; on Vercel the production domain is used automatically. |
| `KV_REST_API_URL`, `KV_REST_API_TOKEN` | Sign-ins and levels when deployed (Upstash Redis). Locally a JSON file is used instead.       |

Without `COINGECKO_API_KEY` the app still runs, in a preview mode the page labels clearly: GeckoTerminal's public API
has no megafilter, so preview cohorts come from the most active pools and overstate survival. The wallet features need
the key.

`npm run build && npm start` runs the production build; `npx tsc --noEmit` and `npm run lint` are the checks.

## How CoinGecko API is used

CoinGecko is the only market data source: every number on the site comes from one of these endpoints.

**Onchain (Solana network)**

| Endpoint                                                                                                    | Used for                                                                                                                          |
| ----------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| `/onchain/pools/megafilter` (`dexes=<launchpad>`, `sort=pool_created_at_desc`, `pool_created_hour_min/max`) | Launchpad Survival cohorts and the launch funnel: launches sampled across each day, and the alive test (liquidity and 24h volume) |
| `/onchain/pools/megafilter` (`sort=h24_volume_usd_desc`)                                                    | DEX Dominance: 24h volume of the busiest Solana pools, by DEX                                                                     |
| `/onchain/networks/solana/tokens/multi/{addresses}`                                                         | Liquidity, volume and graduation status (`launchpad_details.completed`) for every sampled token and for tokens in a wallet        |
| `/onchain/networks/solana/pools/{pool}/ohlcv/hour`                                                          | Hourly price lines for the week's survivors                                                                                       |
| `/onchain/networks/solana/dexes/pumpswap/pools`                                                             | Wallet Tracker: this week's busiest new PumpSwap tokens                                                                           |
| `/onchain/networks/solana/tokens/{token}/top_traders`                                                       | Wallet Tracker: the top 50 traders per token, by realized PnL                                                                     |
| `/onchain/networks/solana/trending_pools`, `/new_pools`                                                     | Trending pools, buy pressure and launches per minute on the Overview                                                              |
| `/onchain/networks/solana/tokens/{address}/pools`                                                           | Pools on a token page                                                                                                             |

**Wallets**

| Endpoint                                              | Used for                                                                |
| ----------------------------------------------------- | ----------------------------------------------------------------------- |
| `/onchain/wallets/{address}/balances?networks=solana` | Wallet value and per-token value; the Wallet Tracker's current holdings |
| `/onchain/wallets/{address}/pnl?networks=solana`      | Realized and unrealized PnL, and each token's average buy price         |
| `/onchain/networks/solana/wallets/{address}/trades`   | The PnL calendar, paged by cursor                                       |

**Market**

| Endpoint                                                                                      | Used for                                                                                     |
| --------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| `/coins/markets` (`category=solana-meme-coins` and six narrative categories)                  | Memecoin Season, Narrative Rotation, SOL vs majors, trading heat, the price ticker and logos |
| `/coins/{id}/market_chart`                                                                    | Rainbow Chart (full history), SOL/BTC and price charts                                       |
| `/coins/list/new`, `/coins/list?include_platform=true`                                        | Launch to listing: new CoinGecko listings whose Solana mint is a pump.fun token              |
| `/coins/{id}`, `/news`, `/search/trending`                                                    | Token pages, news and the Community page                                                     |
| `/exchanges/pumpswap`, `/exchanges/pumpswap/volume_chart`, `/exchanges/{id}`, `/simple/price` | PumpSwap volume, DEX logos and BTC→USD pricing                                               |
| `/derivatives`, `/derivatives/exchanges`                                                      | Funding & OI for SOL perpetuals, with venue logos                                            |
| `/companies/public_treasury/solana`                                                           | SOL Treasuries                                                                               |

Responses are cached with Next.js `"use cache"`: minutes for prices and trending pools, hours for most metrics, a day
for a closed launch cohort, so a page view costs no API calls once warm. CoinGecko is credited next to the data on
every page, following its attribution guide.

## How Solana is used

- **Solana onchain data is the subject.** Launchpads, pools, DEXes, wallets and traders all come from CoinGecko's
  Solana network endpoints. A pump.fun graduation is read from chain data: the mint keeps its `pump` suffix and gains
  a PumpSwap pool.
- **Wallet connect.** "Your bag" connects any Wallet Standard Solana wallet (Phantom, Solflare, Backpack…) or takes a
  pasted address, reads its SPL Token and Token-2022 accounts with `getTokenAccountsByOwner` over Solana RPC, checks
  each launchpad token against the survival rule and pulls the wallet's PnL.
- **Sign in with a Solana wallet.** Signing in asks the wallet to sign a one-time message: no transaction, no fee. The
  server checks the ed25519 signature against the address (which is the public key) and sets a session cookie. The
  signed-in address is the account behind sharing and levels.

## Sharing and levels

- Every metric has a share button (copy link or post to X). Shared links unfurl with a generated 1200×630 image of
  the live number, and `/bag?owner=<address>` unfurls with that wallet's PnL.
- A signed-in wallet's links carry `?ref=<address>`. Each new visitor who opens one counts once: repeat visits from
  the same browser or IP and the owner's own clicks don't count. Visitors and IPs are kept only as keyed hashes.
- Three visitors reach level 2, which unlocks the full lists (graduates and wallets) instead of the top 5. It is free:
  no payment, no transaction.
- Levels are stored in Upstash Redis when `KV_REST_API_URL` and `KV_REST_API_TOKEN` are set (Vercel's Upstash
  integration sets them), and in `.data/levels.json` otherwise. A click is checked and added in one Redis script, so
  two clicks at once can't both count.

## Method

Each page ends with its own method note, and `/method` lists every metric against its endpoint. The core ones:

- **Launchpad Survival.** A cohort is a 24-hour window of launch-pool creation times, N days ago; each launch pool is
  one token. Alive = liquidity across all the token's pools ≥ $5k **and** 24h volume ≥ $1k, measured now. Graduated
  tokens are judged on their migrated pools. Cohorts stop at day 7, because the onchain listing drops dead pools after
  about a week and older cohorts would be survivor bias. Rates carry a 95% Wilson interval.
- **Memecoin Season.** The share of the top 50 Solana memecoins (by market cap) whose 30-day (or 7-day) return beats
  SOL's. 75 or more is memecoin season, 25 or less is SOL season.
- **Wallet Tracker.** The 10 busiest PumpSwap tokens created this week and the top 50 traders on each, summed by
  **realized** PnL only (sold, not paper gains). The top 10 wallets are shown with their four largest holdings now.
- **PnL calendar.** Each sell's realized PnL is its USD value minus the amount sold times the wallet's average buy
  price for that token, summed by day over 30 days. It reads at most 1,000 trades, and only as far back as CoinGecko's
  trade history for the wallet goes; the page says which limit applies.

## Stack

Next.js 16 (App Router, Cache Components), React 19, Tailwind CSS v4, `@wallet-standard/app`, `lucide-react`, and
Node's built-in `crypto` for signatures. Charts are hand-written SVG; share images use `next/og`. Metrics need no
database; only levels use Upstash Redis.

## Screenshots

**Overview**: the odds a pump.fun launch reaches a CoinGecko listing, the launch journey, and the Wallet Tracker.

![Overview](docs/screenshots/overview.png)

**Memecoin Season**: how many of the top 50 Solana memecoins beat SOL over 30 days.

![Memecoin Season](docs/screenshots/memecoin-season.png)

**Narrative Rotation**: each narrative's share of market cap this week against last, with its leaders.

![Narrative Rotation](docs/screenshots/narratives.png)
