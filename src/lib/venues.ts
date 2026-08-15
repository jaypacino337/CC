/**
 * Venue registry — the spine of the desk.
 *
 * Every parameter here is a `Fact`, not a bare number. A Fact carries where it
 * came from and how much weight it can hold. The UI renders that badge next to
 * the value, because a funding interval you half-remember from a blog post and
 * one you read in the venue's own docs are not the same input, and sizing a
 * delta-neutral book off the wrong one costs real money.
 *
 * Rules for editing this file:
 *   - `verified`    you read it in the venue's own docs and linked them
 *   - `reported`    a credible third party says so; the venue has not confirmed
 *   - `unverified`  nobody has confirmed it; treat as a guess
 *   - `conflicting` sources disagree; the note explains how
 *
 * Never promote a Fact's confidence without changing its source. If a value is
 * unknown, leave it null — the UI is built to render "unknown" cleanly, and an
 * honest gap is worth more than a plausible number.
 *
 * Last review: 2026-08-15
 */

export type Confidence = 'verified' | 'reported' | 'unverified' | 'conflicting'

export interface Fact<T> {
  value: T | null
  confidence: Confidence
  source?: string
  note?: string
}

const f = <T,>(
  value: T,
  confidence: Confidence,
  source?: string,
  note?: string,
): Fact<T> => ({ value, confidence, source, note })

/**
 * An unknown value. `T` is inferred from the field being assigned, so an
 * unknown interval is still typed as a number — the gap is in the data, not in
 * the schema.
 */
const unk = <T,>(confidence: Confidence, source?: string, note?: string): Fact<T> => ({
  value: null,
  confidence,
  source,
  note,
})

export interface Venue {
  id: string
  name: string
  chain: string
  /** Matching model — matters for execution quality and slippage. */
  model: string
  url: string
  docs: string
  /** Pre-token venues are the ones where points are the real payoff. */
  tokenless: boolean

  funding: {
    /** Hours between settlements. The single most load-bearing number here. */
    intervalHours: Fact<number>
    /** When in the clock funding actually lands. */
    settlement: Fact<string>
    formula: Fact<string>
    cap: Fact<string>
    interestRate: Fact<string>
  }

  fees: {
    makerBps: Fact<number>
    takerBps: Fact<number>
  }

  points: {
    live: Fact<boolean>
    schedule: Fact<string>
    mechanics: Fact<string>
  }

  api: {
    base: Fact<string>
    fundingHistory: Fact<string>
    rateLimit: Fact<string>
  }

  markets: Fact<number>
  notes: string[]
}

/* ------------------------------------------------------------------ */

export const VENUES: Venue[] = [
  {
    id: 'variational',
    name: 'Variational (Omni)',
    chain: 'Omni / cross-chain deposits',
    model: 'RFQ — market makers stream quotes, no CLOB',
    url: 'https://omni.variational.io',
    docs: 'https://docs.variational.io/omni/trading/funding-rates',
    tokenless: true,
    funding: {
      intervalHours: unk('conflicting',
        'https://docs.variational.io/omni/trading/funding-rates',
        'Variational docs describe the calculation window as inherited: if the market ' +
          'exists on Bybit the window matches Bybit, else Binance, else 1h. Secondary ' +
          'coverage repeatedly states a flat 4h. These cannot both be right, and the ' +
          'difference is up to 8x on any APR you compute. Confirm per market against ' +
          'the order ticket before sizing.',
      ),
      settlement: unk('conflicting',
        undefined,
        'Follows whichever reference window applies. If it really does mirror Bybit, ' +
          'settlement lands on Bybit-style 00:00/08:00/16:00 UTC for those markets — ' +
          'which would make it the only venue here not on a plain hourly clock.',
      ),
      formula: f(
        'Premium sampled every 60s, averaged over the calculation window, plus a fixed interest rate component.',
        'verified',
        'https://docs.variational.io/omni/trading/funding-rates',
      ),
      cap: f('±2% per hour', 'verified', 'https://docs.variational.io/omni/trading/funding-rates'),
      interestRate: f(
        '0.00125% per hour (fixed)',
        'verified',
        'https://docs.variational.io/omni/trading/funding-rates',
      ),
    },
    fees: {
      makerBps: f(0, 'reported', undefined, 'Widely reported as 0/0. Confirm on the order ticket.'),
      takerBps: f(0, 'reported'),
    },
    points: {
      live: f(true, 'reported'),
      schedule: f(
        'Distributed Fridays 00:00 UTC, on activity up to the prior Thursday 00:00 UTC.',
        'reported',
        undefined,
        'The Thursday cutoff is the number that matters: OI held after it counts toward the following week.',
      ),
      mechanics: f(
        'Fixed weekly pool (~150k points) split pro-rata across all participants. Holding open interest is reported to be worth roughly 9x trading the same dollar.',
        'reported',
        undefined,
        "The official formula is private. The 9x hold-vs-trade weight and the pool size are " +
          'community-inferred from self-reported point totals — directionally useful, not exact. ' +
          'The pool being fixed is the important part: your points per dollar fall as everyone else piles in.',
      ),
    },
    api: {
      base: f('https://omni-client-api.prod.ap-northeast-1.variational.io', 'reported'),
      fundingHistory: unk('unverified', undefined, 'No documented historical funding endpoint found.'),
      rateLimit: f('10 req / 10s per IP; 1000 req/min global', 'reported'),
    },
    markets: unk('unverified'),
    notes: [
      'Zero fees plus an RFQ model makes this the cheapest venue here to enter and exit, which is why it dominates the cost-per-point conversation.',
      'RFQ means your fill is a quote, not a book. Size discovery is different — check the quote before assuming depth.',
      'A fixed weekly points pool means points-per-dollar is a function of everyone else. Rising TVL dilutes you even if your position never changes.',
    ],
  },

  {
    id: 'pacifica',
    name: 'Pacifica',
    chain: 'Solana',
    model: 'Order book',
    url: 'https://pacifica.fi',
    docs: 'https://docs.pacifica.fi/trading-on-pacifica/funding-rates',
    tokenless: true,
    funding: {
      intervalHours: f(1, 'verified', 'https://docs.pacifica.fi/trading-on-pacifica/funding-rates'),
      settlement: f(
        'Hourly. The TWAP of the rate over the hour is applied at the close of each interval, then reset.',
        'verified',
        'https://docs.pacifica.fi/trading-on-pacifica/funding-rates',
      ),
      formula: f(
        'Premium index + fixed interest rate, with a clamp that holds funding static through small premium moves. Recalculated every 5s, settled hourly.',
        'verified',
        'https://docs.pacifica.fi/trading-on-pacifica/funding-rates',
      ),
      cap: f('±4% per hour', 'verified', 'https://docs.pacifica.fi/trading-on-pacifica/funding-rates'),
      interestRate: f(
        '0.01% per 8h, with a ±0.05% clamp on the premium',
        'verified',
        'https://docs.pacifica.fi/trading-on-pacifica/funding-rates',
      ),
    },
    fees: {
      makerBps: unk('unverified'),
      takerBps: unk('unverified'),
    },
    points: {
      live: f(true, 'reported'),
      schedule: unk('unverified'),
      mechanics: unk('unverified'),
    },
    api: {
      base: f('https://api.pacifica.fi', 'reported'),
      fundingHistory: f(
        'GET /api/v1/funding_rate/history — params: symbol (required), limit (default 100, max 4000), cursor',
        'verified',
        'https://docs.pacifica.fi/api-documentation/api/rest-api/markets/get-historical-funding',
        'The best documented history endpoint of the six. 4000 records at 1h each is ~166 days of backfill in one page.',
      ),
      rateLimit: unk('unverified'),
    },
    markets: unk('unverified'),
    notes: [
      'The clamp is a real edge: it holds funding flat through small premium wobble, which makes the rate more persistent and easier to hold against than a venue that repriced continuously.',
      'A ±4%/hour cap is enormous. In a squeeze this is the venue where the funding leg can move against you fastest.',
      'Best backfill story here — the documented history endpoint is what makes a genuine backtest possible.',
    ],
  },

  {
    id: 'perpl',
    name: 'Perpl',
    chain: 'Monad',
    model: 'Fully on-chain CLOB — orders, fills and cancels settle in Monad EVM',
    url: 'https://perpl.xyz',
    docs: 'https://docs.perpl.xyz/',
    tokenless: true,
    funding: {
      intervalHours: f(1, 'reported'),
      settlement: unk('unverified', undefined, 'Hourly cadence reported; exact minute-of-hour not confirmed.'),
      formula: unk('unverified'),
      cap: unk('unverified'),
      interestRate: unk('unverified'),
    },
    fees: {
      makerBps: f(5, 'reported'),
      takerBps: f(8.8, 'reported', undefined, 'The most expensive venue in this set by some margin.'),
    },
    points: {
      live: f(true, 'reported'),
      schedule: f('Season 1 opened 10 June 2026.', 'reported'),
      mechanics: unk('unverified'),
    },
    api: {
      base: f('See github.com/PerplFoundation/api-docs — /v1/pub/context returns markets and tokens', 'reported'),
      fundingHistory: unk('unverified'),
      rateLimit: unk('unverified'),
    },
    markets: unk('unverified'),
    notes: [
      'At 8.8bps taker, round-trip taker cost is ~17.6bps. At an hourly interval you need roughly 17.6bps of accumulated funding edge just to get back to flat — that is many hours of typical funding. Enter maker or do not enter.',
      'Fully on-chain CLOB means execution is bounded by Monad block times, not by a matching engine. Model latency risk accordingly.',
    ],
  },

  {
    id: 'phoenix',
    name: 'Phoenix',
    chain: 'Solana',
    model: 'On-chain perpetuals (Ellipsis Labs)',
    url: 'https://www.phoenix.trade',
    docs: 'https://docs.phoenix.trade/',
    tokenless: true,
    funding: {
      intervalHours: f(1, 'reported', 'https://loris.tools/funding/exchange/phoenix'),
      settlement: f('Recalculated hourly against the index price.', 'reported'),
      formula: unk('unverified'),
      cap: unk('unverified'),
      interestRate: unk('unverified'),
    },
    fees: {
      makerBps: unk('unverified'),
      takerBps: f(3.5, 'reported', undefined, 'Reported as ~0.035% per trade; maker/taker split not confirmed.'),
    },
    points: {
      live: unk('unverified', undefined, 'Access-code era; a public points dashboard was not confirmed at review time.'),
      schedule: unk('unverified'),
      mechanics: f(
        'Taker volume, maker liquidity, funding-rate trades and referrals are all tracked on-chain.',
        'reported',
        undefined,
        'On-chain tracking means retroactive crediting is possible — activity before a dashboard exists may still count.',
      ),
    },
    api: {
      base: f('https://docs.phoenix.trade/', 'reported'),
      fundingHistory: unk('unverified'),
      rateLimit: unk('unverified'),
    },
    markets: f(24, 'reported', 'https://loris.tools/funding/exchange/phoenix'),
    notes: [
      'Already covered on loris.tools/funding/exchange/phoenix — the collector here should reconcile against that rather than duplicate it.',
      'Everything settles on-chain, so a Solana RPC is a fallback data path if the REST API is thin.',
    ],
  },

  {
    id: 'ondo',
    name: 'Ondo Perps',
    chain: 'Ondo Global Markets',
    model: 'Equity perps with tokenized stock collateral',
    url: 'https://ondo.finance',
    docs: 'https://ondo.finance',
    tokenless: true,
    funding: {
      intervalHours: unk('unverified',
        undefined,
        'Not confirmed in any source reviewed. Do not assume 1h or 8h — read the order ticket first.',
      ),
      settlement: unk('unverified'),
      formula: unk('unverified'),
      cap: unk('unverified'),
      interestRate: unk('unverified'),
    },
    fees: {
      makerBps: f(1.5, 'reported'),
      takerBps: f(3.5, 'reported'),
    },
    points: {
      live: unk('unverified'),
      schedule: unk('unverified'),
      mechanics: unk('unverified'),
    },
    api: {
      base: unk('unverified'),
      fundingHistory: unk('unverified'),
      rateLimit: unk('unverified'),
    },
    markets: unk('unverified'),
    notes: [
      'Equity perps carry a risk the crypto venues do not: the underlying has a closing bell. Funding behaviour across a weekend or an earnings gap is not the same process as a 24/7 crypto pair, and a hedge that is delta-neutral at the close can gap through your margin before it reopens.',
      'Tokenized stock collateral (SPYon, QQQon) with a reported $100k per-asset cap changes the capital-efficiency maths — your margin can itself be a yielding asset.',
      'The thinnest data of the six. Treat every number on this card as a prompt to go read the docs.',
    ],
  },

  {
    id: 'arcus',
    name: 'Arcus',
    chain: 'Robinhood Chain (Arbitrum L2)',
    model: 'Cross-margined perps on equities, crypto, commodities, indices — from the dYdX team',
    url: 'https://arcus.xyz',
    docs: 'https://arcus.xyz',
    tokenless: true,
    funding: {
      intervalHours: f(1, 'reported'),
      settlement: unk('unverified'),
      formula: unk('unverified'),
      cap: unk('unverified'),
      interestRate: unk('unverified'),
    },
    fees: {
      makerBps: f(0, 'reported', undefined, 'Zero maker during beta — a beta condition, not a standing schedule.'),
      takerBps: unk('unverified', undefined, 'Tiered, with maker rebates paid in epochs.'),
    },
    points: {
      live: unk('unverified'),
      schedule: unk('unverified'),
      mechanics: f(
        'Early access was prioritised by prior perps volume on dYdX, Hyperliquid and Lighter.',
        'reported',
      ),
    },
    api: {
      base: unk('unverified'),
      fundingHistory: unk('unverified'),
      rateLimit: unk('unverified'),
    },
    markets: f(130, 'reported', undefined, 'Reported as 95 stock tokens + 35 RWA perps.'),
    notes: [
      'Maker rebates paid in epochs mean your realised cost is not known at fill time. Any cost-per-point figure computed intra-epoch is provisional.',
      'Same closing-bell caveat as Ondo on the equity and index markets.',
      'Beta fee schedules move. Re-check before sizing anything on the assumption of zero maker.',
    ],
  },
]

export const byId = (id: string): Venue | undefined => VENUES.find((v) => v.id === id)

/* ------------------------------------------------------------------ *
 * Confidence helpers
 * ------------------------------------------------------------------ */

export const CONFIDENCE_LABEL: Record<Confidence, string> = {
  verified: 'VERIFIED',
  reported: 'REPORTED',
  unverified: 'UNVERIFIED',
  conflicting: 'CONFLICTING',
}

export const CONFIDENCE_BLURB: Record<Confidence, string> = {
  verified: "Read in the venue's own documentation.",
  reported: 'Credible third party. The venue has not confirmed it.',
  unverified: 'Nobody has confirmed this. Treat it as a guess.',
  conflicting: 'Sources disagree. Read the note before using this.',
}

/** True when a Fact is safe to compute with rather than merely display. */
export const isUsable = <T,>(fact: Fact<T>): boolean =>
  fact.value !== null && (fact.confidence === 'verified' || fact.confidence === 'reported')

/** Share of a venue's parameters that are actually pinned down. */
export function coverage(v: Venue): { known: number; total: number; pct: number } {
  const facts: Fact<unknown>[] = [
    v.funding.intervalHours,
    v.funding.settlement,
    v.funding.formula,
    v.funding.cap,
    v.funding.interestRate,
    v.fees.makerBps,
    v.fees.takerBps,
    v.points.live,
    v.points.schedule,
    v.points.mechanics,
    v.api.base,
    v.api.fundingHistory,
  ]
  const known = facts.filter((x) => x.value !== null).length
  return { known, total: facts.length, pct: known / facts.length }
}
