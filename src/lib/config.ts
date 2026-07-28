/**
 * CAT TERMINAL — protocol configuration.
 *
 * Everything the front end needs to know about $CSTR lives here. Change these
 * values once and the whole terminal follows.
 *
 * The terminal ships with a deterministic simulation so the UI is fully alive
 * before the backend exists (see `protocol.ts`). The env vars below switch the
 * two seams that are already wired for live services: Mr. CAT's answers and the
 * PRO balance check. The stats, screener and airdrop history are still
 * simulated until `protocol.ts` is pointed at a real indexer.
 */

const env = import.meta.env

export const TOKEN = {
  /** Ticker of this project. */
  symbol: 'CSTR',
  /** Long name shown in headers and documents. */
  name: 'CAT STRATEGY',
  /** Product name of the interface itself. */
  product: 'CAT TERMINAL',
  /** The only asset the treasury is allowed to accumulate. */
  reserve: 'CAT',
  /** Chain the terminal settles on. */
  chain: 'SOLANA',
  /** Contract address — replace at launch. */
  mint: (env.VITE_CSTR_MINT as string | undefined) ?? 'CSTRxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx',
  /** Total supply, purely cosmetic in the header readout. */
  supply: 1_000_000_000,
} as const

export const PROTOCOL = {
  /** Length of one airdrop cycle. Ten minutes. Non-negotiable. */
  cycleMinutes: 10,
  /** First cycle the terminal ever ran. Used to derive history. */
  genesis: Date.parse(
    (env.VITE_GENESIS as string | undefined) ?? '2026-06-01T00:00:00.000Z',
  ),
  /** Share of every buy that is routed straight back to holders. */
  distributionRate: 0.72,
  /** Minimum $CSTR balance required for CAT TERMINAL PRO. */
  premiumThreshold: 250_000,
  /** Treasury wallet, shown on the proof panel. */
  treasury: '9CATdeskAiRDR0PxvQmEowMEow7pAwSTRatEgY1',
} as const

export const LINKS = {
  x: 'https://x.com',
  telegram: 'https://t.me',
  chart: 'https://dexscreener.com',
  explorer: 'https://solscan.io',
  docs: '/protocol',
} as const

/** Optional live endpoints. When unset, the terminal runs on simulation. */
export const ENDPOINTS = {
  /** Chat completion endpoint for Mr. CAT. */
  mrcat: (env.VITE_MRCAT_API as string | undefined) ?? '',
  /** Solana RPC used to verify holder balances for PRO. */
  rpc: (env.VITE_RPC_URL as string | undefined) ?? '',
} as const

export const CYCLE_MS = PROTOCOL.cycleMinutes * 60_000
