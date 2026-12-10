# Survival

**On-chain and market metrics for Solana's long tail, each with the sentence that explains it.**

An analytics dashboard in the style of a professional on-chain terminal, built for Solana and powered by CoinGecko:

| Metric | The question it answers |
| --- | --- |
| SOL Rainbow | Where does SOL trade against its own long-run log trend? |
| Memecoin Season Index | Are Solana memecoins beating SOL, or is SOL beating them? |
| Narrative Rotation | Which Solana narratives (AI agents, DePIN, RWA, DeFi, memes, payments) gained share this week? |
| DEX Dominance | Which DEX carries the volume in Solana's busiest pools? |
| Funding & OI | Are SOL perp longs paying shorts, and where is the open interest? |
| SOL Treasuries | Which public companies hold SOL, and how concentrated is it? |
| Launchpad Survival | How many tokens from pump.fun, LetsBonk, Bags, Meteora DBC and Raydium LaunchLab still have real liquidity 1 to 7 days after launch? |
| Your bag | Which launchpad tokens in my Solana wallet are still alive? |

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
| `GET /coins/solana/market_chart?days=max` | SOL Rainbow: daily price history for the log-trend fit |
| `GET /coins/markets?category=solana-meme-coins` | Memecoin Season: 7d and 30d returns of the top 50 Solana memecoins against SOL |
| `GET /coins/markets?category=…` (six categories, plus `solana-ecosystem` and `stablecoins`) | Narrative Rotation: share of Solana market cap per narrative, now against 7 days ago |
| `GET /onchain/pools/megafilter?networks=solana&sort=h24_volume_usd_desc&include=dex` | DEX Dominance: 24h volume of the 100 busiest Solana pools, by DEX |
| `GET /derivatives` | Funding & OI: SOL perpetuals by venue |
| `GET /companies/public_treasury/solana` | SOL Treasuries |
| `GET /onchain/pools/megafilter` (`dexes=<launchpad>`, `sort=pool_created_at_desc`, `pool_created_hour_min/max`) | Launchpad Survival: up to 120 launches per cohort, 20 from each 4-hour slice of a day 1, 2, 3, 5 and 7 days ago |
| `GET /onchain/networks/solana/tokens/multi/{addresses}` | Today's liquidity (`total_reserve_in_usd`), 24h volume and graduation status (`launchpad_details.completed`) for every sampled token |
| `GET /onchain/networks/solana/tokens/multi/{addresses}?include=top_pools` | Classifying the tokens in a wallet: launchpad of origin, age and liquidity |

The report is cached for an hour (`"use cache"` with `cacheLife`), so a page view costs no API calls once warm.
CoinGecko is credited wherever its data is shown.

## How Solana is used

- **Onchain data.** Pools, DEXes and launchpad tokens all come from CoinGecko's Solana onchain endpoints; market
  metrics cover Solana-ecosystem coins and SOL itself.
- **Wallets.** "Your bag" connects any Wallet Standard Solana wallet (Phantom, Solflare, Backpack…) or takes a pasted
  address, then reads its SPL Token and Token-2022 accounts with `getTokenAccountsByOwner` over Solana RPC.

## Method

Each page ends with its own method note, and `/method` lists every metric against its endpoint. For Launchpad Survival:

- A cohort is a 24-hour window of launch-pool creation times, N days ago. Each launch pool is one token.
- Alive = liquidity across all the token's pools ≥ $5k **and** 24h volume ≥ $1k, measured now. Graduated tokens are
  judged on their migrated pools.
- Cohorts stop at day 7: the onchain listing drops dead pools after about a week, so older cohorts would be survivor
  bias. Rates carry a 95% Wilson interval.

## Stack

Next.js 16 (App Router, Cache Components), React 19, Tailwind CSS v4, `@wallet-standard/app`, `lucide-react`. Charts
are hand-written SVG. No database; every metric is cached for an hour with `"use cache"`.

## Screenshots

_Coming with the first run on the Analyst key._
