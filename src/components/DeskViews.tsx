import { useMemo } from 'react'
import {
  apr,
  fmtApr,
  fmtBps,
  fmtCompactUsd,
  fmtCountdown,
  fmtDuration,
  hourlyRate,
  nextSettlement,
  rankPairs,
  toBps,
  type FundingQuote,
} from '../lib/funding'
import { VENUES, byId } from '../lib/venues'
import { marketsIn, useNow } from '../lib/data'
import { ConfBadge } from './Confidence'

/**
 * Round-trip cost for a venue, in bps.
 *
 * Taker on both sides is the conservative assumption and the one most people
 * actually trade. Returns null when the venue publishes no fee we could
 * confirm — those venues drop out of pair ranking rather than being scored with
 * an assumed zero, which would flatter them enormously.
 */
export function roundTripFeeBps(venueId: string): number | null {
  const v = byId(venueId)
  if (!v) return null
  const taker = v.fees.takerBps.value
  if (taker !== null) return taker * 2
  const maker = v.fees.makerBps.value
  if (maker !== null) return maker * 2
  return null
}

const signClass = (n: number) => (n > 0 ? 'pos' : n < 0 ? 'neg' : 'zero')

function RateCell({ q }: { q: FundingQuote | undefined }) {
  if (!q) return <td className="dim">—</td>

  if (!q.intervalHours) {
    return (
      <td>
        <span className="rate-cell dim" title="Interval unknown — cannot normalise">
          {fmtBps(toBps(q.ratePerInterval))}
          <span className="apr">interval unknown</span>
        </span>
      </td>
    )
  }

  const h = toBps(hourlyRate(q))
  const a = apr(q)
  // Heat saturates around 5bp/hr, which is already a very hot rate.
  const heat = Math.min(0.16, Math.abs(h) / 5 * 0.16)

  return (
    <td className={`heat ${signClass(h)}`} style={{ ['--heat' as string]: heat }}>
      <span className="rate-cell">
        {fmtBps(h)}/h
        <span className="apr">{fmtApr(a)} APR</span>
      </span>
    </td>
  )
}

/** Market × venue funding grid. */
export function FundingMatrix({ quotes }: { quotes: FundingQuote[] }) {
  const markets = useMemo(() => marketsIn(quotes).slice(0, 30), [quotes])
  const present = useMemo(
    () => VENUES.filter((v) => quotes.some((q) => q.venueId === v.id)),
    [quotes],
  )

  if (!markets.length) {
    return (
      <div style={{ padding: 24, color: 'var(--fg-faint)' }}>
        No quotes in the snapshot.
      </div>
    )
  }

  return (
    <div className="table-wrap">
      <table className="log">
        <thead>
          <tr>
            <th>Market</th>
            {present.map((v) => (
              <th key={v.id}>
                {v.name.replace(/ \(.*\)/, '')}
                <div style={{ fontSize: 9.5, color: 'var(--fg-faint)', letterSpacing: '.06em' }}>
                  {v.funding.intervalHours.value === null
                    ? 'interval ?'
                    : `${v.funding.intervalHours.value}h`}
                </div>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {markets.map((m) => (
            <tr key={m}>
              <td className="strong">{m}</td>
              {present.map((v) => (
                <RateCell
                  key={v.id}
                  q={quotes.find((q) => q.market === m && q.venueId === v.id)}
                />
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

/** Best long/short venue pairings, ranked by gross hourly edge. */
export function PairRanker({ quotes, limit = 12 }: { quotes: FundingQuote[]; limit?: number }) {
  const ranked = useMemo(() => {
    const byMarket = new Map<string, FundingQuote[]>()
    for (const q of quotes) {
      const list = byMarket.get(q.market) ?? []
      list.push(q)
      byMarket.set(q.market, list)
    }
    return [...byMarket.values()]
      .flatMap((qs) => rankPairs(qs, roundTripFeeBps))
      .sort((a, b) => b.edge.grossHourlyBps - a.edge.grossHourlyBps)
      .slice(0, limit)
  }, [quotes, limit])

  if (!ranked.length) {
    return (
      <div style={{ padding: 20, color: 'var(--fg-faint)', fontSize: 12 }}>
        No rankable pairs. A leg is only ranked once its venue publishes a confirmed funding
        interval — an unknown interval cannot be normalised, and guessing it would corrupt every
        number downstream.
      </div>
    )
  }

  const anyUnknownFees = ranked.some((r) => !r.feesKnown)

  return (
    <div className="table-wrap">
      <table className="log">
        <thead>
          <tr>
            <th>Market</th>
            <th>Long (pay)</th>
            <th>Short (earn)</th>
            <th className="num">Gross edge</th>
            <th className="num">Gross APR</th>
            <th className="num">Fees</th>
            <th className="num">Breakeven</th>
          </tr>
        </thead>
        <tbody>
          {ranked.map((r, i) => (
            <tr key={`${r.long.market}-${r.long.venueId}-${r.short.venueId}-${i}`}>
              <td className="strong">{r.long.market}</td>
              <td className="dim">{byId(r.long.venueId)?.name ?? r.long.venueId}</td>
              <td className="dim">{byId(r.short.venueId)?.name ?? r.short.venueId}</td>
              <td className="num pos">{fmtBps(r.edge.grossHourlyBps)}/h</td>
              <td className="num pos">{fmtApr(r.edge.grossApr)}</td>
              <td className="num dim">
                {r.feesKnown ? (
                  `${r.edge.totalFeeBps.toFixed(1)}bp`
                ) : (
                  <span title="One of these venues publishes no fee we could confirm">unknown</span>
                )}
              </td>
              <td className="num">
                {!r.feesKnown || r.edge.breakevenHours === null
                  ? '—'
                  : fmtDuration(r.edge.breakevenHours)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {anyUnknownFees && (
        <div
          style={{
            padding: '10px 12px',
            borderTop: '1px solid var(--line)',
            color: 'var(--fg-faint)',
            fontSize: 11,
          }}
        >
          Rows marked <span className="dim">unknown</span> involve a venue with no confirmed fee
          schedule. Gross edge is still correct — it depends only on the two rates — but breakeven
          and net cannot be computed, so they are left blank rather than shown optimistically.
        </div>
      )}
    </div>
  )
}

/**
 * When each venue next pays.
 *
 * Interval mismatch is the whole reason this panel exists: a pair with an
 * hourly leg and a four-hourly leg does not settle together, and the gap is
 * where both the edge and the nastiest surprises live.
 */
export function PayoutClocks() {
  const now = useNow(1000)

  return (
    <div className="clocks">
      {VENUES.map((v) => {
        const interval = v.funding.intervalHours.value
        if (interval === null) {
          return (
            <div className="clock-card" key={v.id}>
              <div className="venue">
                {v.name.replace(/ \(.*\)/, '')} <ConfBadge c={v.funding.intervalHours.confidence} />
              </div>
              <div className="t unknown">not established</div>
              <div className="sub">no countdown until the interval is confirmed</div>
            </div>
          )
        }
        const next = nextSettlement(interval, now)
        const ms = next - now
        const soon = ms < 5 * 60_000
        return (
          <div className={`clock-card${soon ? ' soon' : ''}`} key={v.id}>
            <div className="venue">
              {v.name.replace(/ \(.*\)/, '')} <ConfBadge c={v.funding.intervalHours.confidence} />
            </div>
            <div className="t">{fmtCountdown(ms)}</div>
            <div className="sub">
              every {interval}h · next {new Date(next).toISOString().slice(11, 16)}Z
            </div>
          </div>
        )
      })}
    </div>
  )
}

/** Per-venue collector health, straight from the snapshot. */
export function CollectorStatus({
  venues,
}: {
  venues: Array<{ venueId: string; ok: boolean; error?: string; marketCount: number }>
}) {
  const rows = VENUES.map((v) => ({
    venue: v,
    result: venues.find((r) => r.venueId === v.id),
  }))

  return (
    <div className="table-wrap">
      <table className="log" style={{ minWidth: 560 }}>
        <thead>
          <tr>
            <th>Venue</th>
            <th>Status</th>
            <th className="num">Markets</th>
            <th>Detail</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(({ venue, result }) => (
            <tr key={venue.id}>
              <td className="strong">{venue.name}</td>
              <td>
                {!result ? (
                  <span className="chip-v unverified">NOT RUN</span>
                ) : result.ok ? (
                  <span className="chip-v verified">OK</span>
                ) : (
                  <span className="chip-v unverified">NEEDS ENDPOINT</span>
                )}
              </td>
              <td className="num dim">{result?.marketCount ?? 0}</td>
              <td className="dim" style={{ maxWidth: 420, fontSize: 11 }}>
                {result?.error ?? (result?.ok ? 'collecting' : 'collector has not run')}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export function OiSummary({ quotes }: { quotes: FundingQuote[] }) {
  const total = quotes.reduce((s, q) => s + (q.openInterestUsd ?? 0), 0)
  if (!total) return null
  return <>{fmtCompactUsd(total)} OI observed</>
}
