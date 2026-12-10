# Survival

**How many Solana launchpad tokens are still alive 1, 3, 7, 14 and 30 days after launch?**

Survival samples fresh launches from pump.fun, LetsBonk, Bags, Meteora DBC and Raydium LaunchLab, checks each one
against a simple bar (at least $5k of liquidity and $1k of 24-hour volume today) and draws a survival curve per
launchpad. Connect a Solana wallet, or paste any address, to see which launchpad tokens in it are alive or dead and
what share of their peers make it to the next cohort.

Built for the CoinGecko × Superteam Long Tail hackathon, Analytics, Data & Media track. The whole project was built
from 11 December 2026.

## Run it

```bash
cp .env.example .env.local   # add your CoinGecko API key
npm install
npm run dev                  # http://localhost:3000
```

Without `COINGECKO_API_KEY` the app still runs, in a preview mode the page labels clearly: GeckoTerminal's public API
has no megafilter, so preview cohorts come from the most active pools and overstate survival.

## How CoinGecko API is used

| Endpoint | Used for |
| --- | --- |
| `GET /onchain/pools/megafilter` (`networks=solana`, `dexes=<launchpad>`, `sort=pool_created_at_desc`, `pool_created_hour_min/max`) | Sampling each cohort: the 60 most recent launch pools created in a 24-hour window 1, 3, 7, 14 and 30 days ago |
| `GET /onchain/networks/solana/tokens/multi/{addresses}` | Today's liquidity (`total_reserve_in_usd`), 24h volume and graduation status (`launchpad_details.completed`) for every sampled token |
| `GET /onchain/networks/solana/tokens/multi/{addresses}?include=top_pools` | Classifying the tokens in a wallet: launchpad of origin, age and liquidity |

The report is cached for an hour (`"use cache"` with `cacheLife`), so a page view costs no API calls once warm.
CoinGecko is credited wherever its data is shown.

## How Solana is used

- **Onchain data.** Every sampled token is a Solana launch, read through CoinGecko's Solana onchain endpoints.
- **Wallets.** "Your bag" connects any Wallet Standard Solana wallet (Phantom, Solflare, Backpack…) or takes a pasted
  address, then reads its SPL Token and Token-2022 accounts with `getTokenAccountsByOwner` over Solana RPC.

## Method

- A cohort is a 24-hour window of launch-pool creation times, N days ago. Each launch pool is one token.
- Alive = liquidity across all the token's pools ≥ $5k **and** 24h volume ≥ $1k, measured now. Graduated tokens are
  judged on their migrated pools.
- Rates carry a 95% Wilson interval, shown on the table, because 60 launches is a sample, not a census.

## Stack

Next.js 16 (App Router, Cache Components), React 19, Tailwind CSS v4, `@wallet-standard/app`. No database.

## Screenshots

_Coming with the first run on the Analyst key._
