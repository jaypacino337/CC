/**
 * Variational (Omni) — RFQ venue, zero fees.
 *
 * Two things make this adapter the awkward one.
 *
 * 1. The funding interval is not a constant. Variational's docs describe the
 *    calculation window as inherited from a reference venue — Bybit if the
 *    market trades there, else Binance, else 1h. Third-party coverage says a
 *    flat 4h. Until that is settled, this adapter emits `intervalHours: null`
 *    and the desk refuses to normalise it rather than guessing. A wrong
 *    interval silently scales every APR by up to 8x.
 *
 * 2. Rate limits are tight: 10 req / 10s per IP, 1000/min global. Fetch the
 *    market list in one call; do not fan out per market.
 *
 *    base: https://omni-client-api.prod.ap-northeast-1.variational.io
 */

import { getJson } from '../lib/http.mjs'

export const id = 'variational'
/** Deliberately null. See note 1 above. */
export const intervalHours = null
export const ENDPOINT_STATUS = {
  base: 'reported',
  markets: 'inferred',
}

const BASE =
  process.env.VARIATIONAL_API ??
  'https://omni-client-api.prod.ap-northeast-1.variational.io'

export async function fetchQuotes() {
  const stats = await getJson(`${BASE}/api/v1/market/stats`)
  const rows = normalise(stats)
  if (!rows.length) {
    throw new Error(
      'Market stats came back empty or in an unexpected shape. The path is inferred ' +
        'from public references, not from the docs — verify it and adjust normalise().',
    )
  }

  const now = Date.now()
  return rows.map((r) => ({
    venueId: id,
    market: r.symbol,
    // Docs state rates are decimals returned as strings.
    ratePerInterval: Number(r.funding_rate),
    // Null until the window question is resolved. The UI renders this as
    // "interval unknown" and excludes the venue from pair ranking.
    intervalHours: r.intervalHours ?? intervalHours,
    observedAt: now,
    openInterestUsd: numOrNull(r.open_interest),
  })).filter((q) => Number.isFinite(q.ratePerInterval))
}

function normalise(stats) {
  const list = stats?.data ?? stats?.markets ?? stats
  if (!Array.isArray(list)) return []
  return list
    .map((m) => ({
      symbol: m.symbol ?? m.instrument ?? m.market,
      funding_rate: m.funding_rate ?? m.fundingRate,
      open_interest: m.open_interest ?? m.openInterest,
      intervalHours: null,
    }))
    .filter((m) => typeof m.symbol === 'string' && m.funding_rate != null)
}

const numOrNull = (v) => (Number.isFinite(Number(v)) ? Number(v) : null)
