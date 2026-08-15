/**
 * Pacifica — Solana, hourly funding.
 *
 * The only venue in this set with a properly documented historical funding
 * endpoint, which makes it the reference implementation for the others and the
 * one venue where a real backtest is straightforward.
 *
 *   docs: https://docs.pacifica.fi/api-documentation/api/rest-api/markets/get-historical-funding
 *   GET /api/v1/funding_rate/history?symbol=BTC&limit=100&cursor=…
 *        limit default 100, max 4000. At 1h intervals, 4000 rows ≈ 166 days.
 *
 * ENDPOINT_STATUS notes which paths came from the docs and which are inferred.
 * The history path is documented. The market-list path is inferred from the
 * same REST tree and is the first thing to check if this adapter fails.
 */

import { getJson } from '../lib/http.mjs'

export const id = 'pacifica'
export const intervalHours = 1
export const ENDPOINT_STATUS = {
  markets: 'inferred',
  fundingHistory: 'documented',
}

const BASE = process.env.PACIFICA_API ?? 'https://api.pacifica.fi'

export async function fetchQuotes() {
  const info = await getJson(`${BASE}/api/v1/info`)
  const markets = normaliseMarkets(info)
  if (!markets.length) {
    throw new Error(
      'Market list came back empty. The /api/v1/info shape is inferred — inspect the ' +
        'raw response and adjust normaliseMarkets().',
    )
  }

  const now = Date.now()
  const quotes = []

  for (const m of markets) {
    // One row is enough for the live desk; the backfill script pages deeper.
    const history = await getJson(
      `${BASE}/api/v1/funding_rate/history?symbol=${encodeURIComponent(m.symbol)}&limit=1`,
    )
    const row = (history?.data ?? history)?.[0]
    if (!row) continue

    const rate = Number(row.funding_rate ?? row.rate)
    if (!Number.isFinite(rate)) continue

    quotes.push({
      venueId: id,
      market: m.symbol,
      ratePerInterval: rate,
      intervalHours,
      observedAt: now,
      openInterestUsd: numOrNull(m.open_interest),
    })
  }

  return quotes
}

/** Pull the backfill for one market. Used by `npm run backfill`. */
export async function fetchHistory(symbol, limit = 4000) {
  const res = await getJson(
    `${BASE}/api/v1/funding_rate/history?symbol=${encodeURIComponent(symbol)}&limit=${limit}`,
  )
  const rows = res?.data ?? res ?? []
  return rows
    .map((r) => ({
      ts: Number(r.timestamp ?? r.created_at),
      rate: Number(r.funding_rate ?? r.rate),
    }))
    .filter((r) => Number.isFinite(r.ts) && Number.isFinite(r.rate))
}

function normaliseMarkets(info) {
  const list = info?.data ?? info?.markets ?? info
  if (!Array.isArray(list)) return []
  return list
    .map((m) => ({
      symbol: m.symbol ?? m.market ?? m.name,
      open_interest: m.open_interest ?? m.openInterest,
    }))
    .filter((m) => typeof m.symbol === 'string')
}

const numOrNull = (v) => (Number.isFinite(Number(v)) ? Number(v) : null)
