import { useMemo, useState } from 'react'
import { Panel, SectionHead } from '../components/Panel'
import { roundTripFeeBps } from '../components/DeskViews'
import { DataBanner } from '../components/Chrome'
import { marketsIn, type LoadState } from '../lib/data'
import { VENUES, byId } from '../lib/venues'
import {
  capitalEfficiency,
  farmValue,
  fmtApr,
  fmtBps,
  fmtDuration,
  fmtUsd,
  fromBps,
  hourlyRate,
  liquidationDistance,
  marginRequired,
  pairEdge,
  pointsEconomics,
  syncHours,
  toBps,
  type FundingQuote,
} from '../lib/funding'

const num = (s: string, fallback = 0) => {
  const n = Number(s)
  return Number.isFinite(n) ? n : fallback
}

function Field({
  label,
  children,
}: {
  label: string
  children: React.ReactNode
}) {
  return (
    <div className="calc-field">
      <label>{label}</label>
      {children}
    </div>
  )
}

function Row({
  k,
  value,
  sub,
  headline,
  tone,
}: {
  k: string
  value: string
  sub?: string
  headline?: boolean
  tone?: 'pos' | 'neg'
}) {
  return (
    <div className={`result-row${headline ? ' headline' : ''}`}>
      <span className="k">{k}</span>
      <span className={`val ${tone ?? ''}`}>
        {value}
        {sub && <small>{sub}</small>}
      </span>
    </div>
  )
}

export default function Calc({ state }: { state: LoadState }) {
  const quotes = state.status === 'ok' ? state.snapshot.quotes : []
  const markets = useMemo(() => marketsIn(quotes), [quotes])

  const [market, setMarket] = useState('')
  const [longVenue, setLongVenue] = useState(VENUES[1].id)
  const [shortVenue, setShortVenue] = useState(VENUES[3].id)

  // Rates are entered in bps per hour — the normalised form, so the calculator
  // never has to guess an interval the user has not confirmed.
  const [longRate, setLongRate] = useState('0.40')
  const [shortRate, setShortRate] = useState('2.10')

  const [notional, setNotional] = useState('100000')
  const [leverage, setLeverage] = useState('3')
  const [mmr, setMmr] = useState('0.5')
  const [hours, setHours] = useState('168')

  const [points, setPoints] = useState('')
  const [pointValue, setPointValue] = useState('')

  /** Pull live rates for a market when the snapshot has them. */
  const applyLive = (m: string) => {
    setMarket(m)
    const pick = (venueId: string): FundingQuote | undefined =>
      quotes.find((q) => q.market === m && q.venueId === venueId && q.intervalHours)
    const l = pick(longVenue)
    const s = pick(shortVenue)
    if (l) setLongRate(toBps(hourlyRate(l)).toFixed(3))
    if (s) setShortRate(toBps(hourlyRate(s)).toFixed(3))
  }

  const result = useMemo(() => {
    const n = num(notional)
    const lev = Math.max(1, num(leverage, 1))
    const h = Math.max(0, num(hours))
    const lBps = num(longRate)
    const sBps = num(shortRate)

    const mk = (venueId: string, bpsPerHour: number): FundingQuote => ({
      venueId,
      market: market || 'MANUAL',
      // Rates are entered already normalised to the hour, so interval is 1.
      ratePerInterval: fromBps(bpsPerHour),
      intervalHours: 1,
      observedAt: Date.now(),
    })

    const lFee = roundTripFeeBps(longVenue)
    const sFee = roundTripFeeBps(shortVenue)
    // An unpublished fee is treated as zero here but flagged in the UI, because
    // the alternative — refusing to calculate — is less useful in a what-if tool.
    const feesKnown = lFee !== null && sFee !== null

    const edge = pairEdge(
      { venueId: longVenue, quote: mk(longVenue, lBps), roundTripFeeBps: lFee ?? 0 },
      { venueId: shortVenue, quote: mk(shortVenue, sBps), roundTripFeeBps: sFee ?? 0 },
    )

    const position = { notionalUsd: n, leverage: lev, maintenanceMargin: num(mmr) / 100 }
    const netUsd = n * fromBps(edge.netBpsOverHours(h))
    const grossUsd = n * fromBps(edge.grossHourlyBps * h)

    const pts = num(points)
    const econ = pointsEconomics({
      notionalUsd: n,
      hoursHeld: h,
      netPnlUsd: netUsd,
      pointsAccrued: pts,
    })
    const pv = num(pointValue)
    const farm = pts > 0 && pv > 0 ? farmValue(pts, pv, netUsd) : null

    const lInterval = byId(longVenue)?.funding.intervalHours.value
    const sInterval = byId(shortVenue)?.funding.intervalHours.value
    const sync =
      lInterval && sInterval ? syncHours(lInterval, sInterval) : null

    return {
      edge,
      netUsd,
      grossUsd,
      margin: marginRequired(position),
      capEff: capitalEfficiency(position),
      liqDist: liquidationDistance(position),
      econ,
      farm,
      feesKnown,
      sync,
      pts,
    }
  }, [
    notional,
    leverage,
    hours,
    longRate,
    shortRate,
    longVenue,
    shortVenue,
    mmr,
    points,
    pointValue,
    market,
  ])

  return (
    <div className="shell">
      <div className="section" style={{ marginTop: 28 }}>
        <SectionHead index="//" title="Position calculator" sub="net edge, breakeven, cost per point" />

        <DataBanner state={state} />

        <div className="grid-2">
          <Panel title="Inputs" accent="blue">
            <div className="calc-grid">
              <Field label="Market">
                <select
                  className="input"
                  value={market}
                  onChange={(e) => applyLive(e.target.value)}
                >
                  <option value="">manual entry</option>
                  {markets.map((m) => (
                    <option key={m} value={m}>
                      {m} (live)
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Long venue (you pay)">
                <select
                  className="input"
                  value={longVenue}
                  onChange={(e) => setLongVenue(e.target.value)}
                >
                  {VENUES.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.name}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Short venue (you earn)">
                <select
                  className="input"
                  value={shortVenue}
                  onChange={(e) => setShortVenue(e.target.value)}
                >
                  {VENUES.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.name}
                    </option>
                  ))}
                </select>
              </Field>

              <Field label="Long rate (bps / hour)">
                <input
                  className="input"
                  value={longRate}
                  onChange={(e) => setLongRate(e.target.value)}
                  inputMode="decimal"
                />
              </Field>
              <Field label="Short rate (bps / hour)">
                <input
                  className="input"
                  value={shortRate}
                  onChange={(e) => setShortRate(e.target.value)}
                  inputMode="decimal"
                />
              </Field>
              <Field label="Notional per leg (USD)">
                <input
                  className="input"
                  value={notional}
                  onChange={(e) => setNotional(e.target.value)}
                  inputMode="decimal"
                />
              </Field>
              <Field label="Leverage (×)">
                <input
                  className="input"
                  value={leverage}
                  onChange={(e) => setLeverage(e.target.value)}
                  inputMode="decimal"
                />
              </Field>
              <Field label="Maintenance margin (%)">
                <input
                  className="input"
                  value={mmr}
                  onChange={(e) => setMmr(e.target.value)}
                  inputMode="decimal"
                />
              </Field>
              <Field label="Hold time (hours)">
                <input
                  className="input"
                  value={hours}
                  onChange={(e) => setHours(e.target.value)}
                  inputMode="decimal"
                />
              </Field>
              <Field label="Points expected (optional)">
                <input
                  className="input"
                  value={points}
                  onChange={(e) => setPoints(e.target.value)}
                  placeholder="over the hold window"
                  inputMode="decimal"
                />
              </Field>
              <Field label="Assumed $/point (optional)">
                <input
                  className="input"
                  value={pointValue}
                  onChange={(e) => setPointValue(e.target.value)}
                  placeholder="pure guess"
                  inputMode="decimal"
                />
              </Field>
            </div>

            {!result.feesKnown && (
              <div className="banner warn" style={{ marginTop: 14, marginBottom: 0 }}>
                <span className="icon">▲</span>
                <div>
                  <b>One of these venues publishes no fee we could confirm</b>
                  Fees are being treated as zero for the leg we do not know, which flatters the
                  result. Check the real schedule before believing the breakeven.
                </div>
              </div>
            )}
          </Panel>

          <div>
            <Panel title="Result" accent="green">
              <Row
                k="Net over window"
                value={fmtUsd(result.netUsd)}
                sub={`${fmtDuration(num(hours))} · after both legs' round trip`}
                headline
                tone={result.netUsd >= 0 ? 'pos' : 'neg'}
              />
              <Row
                k="Gross edge"
                value={`${fmtBps(result.edge.grossHourlyBps)}/h`}
                sub={`${fmtApr(result.edge.grossApr)} APR`}
                tone={result.edge.grossHourlyBps >= 0 ? 'pos' : 'neg'}
              />
              <Row k="Gross funding" value={fmtUsd(result.grossUsd)} sub="before fees" />
              <Row
                k="Fee drag"
                value={`${result.edge.totalFeeBps.toFixed(1)}bp`}
                sub={fmtUsd(-num(notional) * fromBps(result.edge.totalFeeBps))}
                tone="neg"
              />
              <Row
                k="Breakeven hold"
                value={
                  result.edge.breakevenHours === null
                    ? 'never'
                    : fmtDuration(result.edge.breakevenHours)
                }
                sub="funding needed to cover entry + exit"
              />
              {result.sync !== null && (
                <Row
                  k="Legs sync in"
                  value={fmtDuration(result.sync)}
                  sub="both legs settled at least once"
                />
              )}
            </Panel>

            <div style={{ height: 12 }} />

            <Panel title="Capital & risk" accent="amber">
              <Row
                k="Margin required"
                value={fmtUsd(result.margin, 0)}
                sub="both legs combined"
              />
              <Row
                k="Capital efficiency"
                value={`${result.capEff.toFixed(1)}×`}
                sub="notional working per dollar posted"
              />
              <Row
                k="Liquidation distance"
                value={`${(result.liqDist * 100).toFixed(2)}%`}
                sub="adverse move that takes out the losing leg"
                tone={result.liqDist < 0.05 ? 'neg' : undefined}
              />
              <Row
                k="Return on margin"
                value={
                  result.margin > 0
                    ? `${((result.netUsd / result.margin) * 100).toFixed(2)}%`
                    : '—'
                }
                sub="over the hold window, not annualised"
                tone={result.netUsd >= 0 ? 'pos' : 'neg'}
              />
            </Panel>
          </div>
        </div>

        {result.pts > 0 && (
          <div style={{ marginTop: 18 }}>
            <Panel title="Points economics" accent="red">
              <div className="grid-2">
                <div>
                  <Row
                    k="Cost per point"
                    value={
                      result.econ.costPerPoint === null
                        ? '—'
                        : fmtUsd(result.econ.costPerPoint, 4)
                    }
                    sub={result.econ.free ? 'negative — the carry paid you to farm' : 'what each point cost you'}
                    headline
                    tone={result.econ.free ? 'pos' : 'neg'}
                  />
                  <Row
                    k="Cost per $1M notional"
                    value={fmtUsd(result.econ.costPerMillion)}
                    sub="the figure people quote publicly"
                    tone={result.econ.costPerMillion <= 0 ? 'pos' : 'neg'}
                  />
                  <Row
                    k="Breakeven point value"
                    value={
                      result.econ.breakevenPointValue === null
                        ? '—'
                        : fmtUsd(Math.max(0, result.econ.breakevenPointValue), 4)
                    }
                    sub="above this, the farm paid for itself"
                  />
                </div>
                <div>
                  {result.farm ? (
                    <>
                      <Row
                        k="Gross airdrop value"
                        value={fmtUsd(result.farm.gross, 0)}
                        sub="at your assumed point value"
                        tone="pos"
                      />
                      <Row
                        k="Net of carry"
                        value={fmtUsd(result.farm.net, 0)}
                        sub="airdrop value plus funding result"
                        tone={result.farm.net >= 0 ? 'pos' : 'neg'}
                      />
                      <Row
                        k="Return multiple"
                        value={
                          result.farm.multiple === null
                            ? '∞'
                            : `${result.farm.multiple.toFixed(1)}×`
                        }
                        sub={
                          result.farm.multiple === null
                            ? 'carry was free or better'
                            : 'gross value ÷ carry cost'
                        }
                      />
                    </>
                  ) : (
                    <div style={{ color: 'var(--fg-faint)', fontSize: 12, paddingTop: 8 }}>
                      Add an assumed $/point to model the payoff. There is no honest default for
                      that field — the value depends on an FDV that does not exist and a
                      denominator that grows every day someone else deposits.
                    </div>
                  )}
                </div>
              </div>

              <div className="banner warn" style={{ marginTop: 14, marginBottom: 0 }}>
                <span className="icon">▲</span>
                <div>
                  <b>Points forecasts are scenarios, not projections</b>
                  Both point accrual and point value are guesses. Variational&rsquo;s pool is
                  reported to be fixed per week and split pro-rata, which means your points per
                  dollar fall as everyone else&rsquo;s deposits rise — a farm that pencils today
                  can halve without your position changing at all.
                </div>
              </div>
            </Panel>
          </div>
        )}
      </div>
    </div>
  )
}
