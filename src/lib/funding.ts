/**
 * Funding arbitrage maths.
 *
 * Sign convention, used everywhere in this codebase without exception:
 *
 *   rate > 0  →  longs pay shorts
 *   rate < 0  →  shorts pay longs
 *
 * So a short position earns a positive rate and a long position earns a
 * negative one. Getting this backwards is the single most expensive mistake
 * available in this file, which is why every function that depends on it names
 * its legs `longVenue` / `shortVenue` rather than `a` / `b`.
 *
 * Rates are decimals per settlement interval (0.0001 = 1bp per interval), which
 * is how every venue publishes them. They are only comparable across venues
 * after normalising for interval length — see `hourlyRate`. A 1bp hourly rate
 * and a 1bp eight-hourly rate differ by 8x, and quoting them side by side
 * without normalising is how people talk themselves into a losing pair.
 */

export const BPS = 1e-4
export const HOURS_PER_YEAR = 8760

export interface FundingQuote {
  venueId: string
  market: string
  /** Decimal per settlement interval. */
  ratePerInterval: number
  /** Hours between settlements at this venue for this market. */
  intervalHours: number
  /** When the collector observed this. */
  observedAt: number
  openInterestUsd?: number | null
  /** Some venues publish a predicted next rate alongside the current one. */
  predictedNext?: number | null
}

/* ------------------------------------------------------------------ *
 * Normalisation
 * ------------------------------------------------------------------ */

/** Interval-independent hourly rate. The only form safe to compare across venues. */
export const hourlyRate = (q: Pick<FundingQuote, 'ratePerInterval' | 'intervalHours'>): number =>
  q.intervalHours > 0 ? q.ratePerInterval / q.intervalHours : 0

/** Simple (non-compounded) annualised rate. */
export const apr = (q: Pick<FundingQuote, 'ratePerInterval' | 'intervalHours'>): number =>
  hourlyRate(q) * HOURS_PER_YEAR

/**
 * Compounded annual rate, for when funding is actually reinvested.
 * Diverges hard from `apr` at high rates — at 4%/hour they are not close.
 */
export function apy(q: Pick<FundingQuote, 'ratePerInterval' | 'intervalHours'>): number {
  const h = hourlyRate(q)
  if (h <= -1) return -1
  return Math.pow(1 + h, HOURS_PER_YEAR) - 1
}

export const toBps = (decimal: number): number => decimal / BPS
export const fromBps = (bps: number): number => bps * BPS

/* ------------------------------------------------------------------ *
 * Pair edge
 * ------------------------------------------------------------------ */

export interface Leg {
  venueId: string
  quote: FundingQuote
  /** Round-trip cost of getting in and out of this leg, in bps of notional. */
  roundTripFeeBps: number
}

export interface PairEdge {
  /** Hourly funding you keep, in bps of notional, before fees. */
  grossHourlyBps: number
  grossApr: number
  /** Both legs' round-trip fees. */
  totalFeeBps: number
  /** Hours of funding needed to pay off entry and exit. */
  breakevenHours: number | null
  /** Net bps after fees, given a holding period. */
  netBpsOverHours: (hours: number) => number
  /** Net APR assuming the position is held a full year (fees amortise to ~nothing). */
  netAprHeldYear: number
}

/**
 * Edge from being long one venue and short another on the same market.
 *
 * You earn the short leg's rate and pay the long leg's rate, both normalised to
 * hourly. Positive result means the pair pays you to hold it.
 */
export function pairEdge(longLeg: Leg, shortLeg: Leg): PairEdge {
  const earnedOnShort = hourlyRate(shortLeg.quote)
  const paidOnLong = hourlyRate(longLeg.quote)
  const grossHourly = earnedOnShort - paidOnLong

  const grossHourlyBps = toBps(grossHourly)
  const totalFeeBps = longLeg.roundTripFeeBps + shortLeg.roundTripFeeBps

  const breakevenHours =
    grossHourlyBps > 0 ? totalFeeBps / grossHourlyBps : null

  return {
    grossHourlyBps,
    grossApr: grossHourly * HOURS_PER_YEAR,
    totalFeeBps,
    breakevenHours,
    netBpsOverHours: (hours: number) => grossHourlyBps * hours - totalFeeBps,
    netAprHeldYear: grossHourly * HOURS_PER_YEAR - fromBps(totalFeeBps),
  }
}

export interface RankedPair {
  long: FundingQuote
  short: FundingQuote
  edge: PairEdge
  /** False when either venue publishes no fee we could confirm. */
  feesKnown: boolean
  /**
   * Open interest on the *thinner* leg, which is what actually caps the size
   * you can run. Null when either leg does not report OI.
   */
  oiUsd: number | null
}

/**
 * Rank every venue pairing for a market, best first.
 *
 * A leg whose interval is unknown is dropped outright — it cannot be normalised,
 * and guessing would silently corrupt everything downstream.
 *
 * An unknown *fee* is different. Gross edge is a pure function of the two rates,
 * so it stays valid; only breakeven and net depend on fees. Those pairs are
 * ranked with the unknown leg's fee treated as zero and flagged `feesKnown:
 * false`, so the caller can show the gross number and suppress the derived ones.
 * Dropping them entirely would hide real edge for a reason the reader could fix
 * in one visit to a fee page.
 */
export function rankPairs(
  quotes: FundingQuote[],
  feeBpsFor: (venueId: string) => number | null,
): RankedPair[] {
  const usable = quotes.filter((q) => q.intervalHours > 0 && Number.isFinite(q.ratePerInterval))
  const out: RankedPair[] = []

  for (const a of usable) {
    for (const b of usable) {
      if (a.venueId === b.venueId) continue
      const aFee = feeBpsFor(a.venueId)
      const bFee = feeBpsFor(b.venueId)
      const feesKnown = aFee !== null && bFee !== null

      const edge = pairEdge(
        { venueId: a.venueId, quote: a, roundTripFeeBps: aFee ?? 0 },
        { venueId: b.venueId, quote: b, roundTripFeeBps: bFee ?? 0 },
      )
      const oiUsd =
        a.openInterestUsd != null && b.openInterestUsd != null
          ? Math.min(a.openInterestUsd, b.openInterestUsd)
          : null

      if (edge.grossHourlyBps > 0) out.push({ long: a, short: b, edge, feesKnown, oiUsd })
    }
  }

  return out.sort((x, y) => y.edge.grossHourlyBps - x.edge.grossHourlyBps)
}

/**
 * Rank by capacity rather than by rate.
 *
 * A 3bp/hour edge on a market with $200k of OI is a worse farm than 0.8bp/hour
 * on one with $20M, because points accrue to OI held and the thin market caps
 * how much you can hold. This sorts by the carry-adjusted capacity actually
 * available: OI you can run, weighted by whether the carry is free.
 */
export const byCapacity = (pairs: RankedPair[]): RankedPair[] =>
  [...pairs].sort((x, y) => {
    const xs = (x.oiUsd ?? 0) * Math.max(0, x.edge.grossHourlyBps)
    const ys = (y.oiUsd ?? 0) * Math.max(0, y.edge.grossHourlyBps)
    return ys - xs
  })

/* ------------------------------------------------------------------ *
 * Settlement clock
 * ------------------------------------------------------------------ */

/**
 * Next settlement timestamp for a venue on a plain interval clock anchored to
 * the UTC epoch (00:00 UTC divides evenly into 1h, 4h and 8h, so this is right
 * for every venue that settles on a round schedule).
 *
 * `offsetMinutes` exists for venues that settle off the hour. Do not invent one
 * — leave it at zero until the venue's own docs give you a number.
 */
export function nextSettlement(
  intervalHours: number,
  now: number = Date.now(),
  offsetMinutes = 0,
): number {
  const period = intervalHours * 3_600_000
  const offset = offsetMinutes * 60_000
  if (period <= 0) return now
  return Math.ceil((now - offset) / period) * period + offset
}

/** Settlements a position would collect if opened now and held `hours`. */
export function settlementsInWindow(
  intervalHours: number,
  hours: number,
  now: number = Date.now(),
): number {
  if (intervalHours <= 0) return 0
  const end = now + hours * 3_600_000
  let count = 0
  let t = nextSettlement(intervalHours, now)
  while (t <= end) {
    count++
    t += intervalHours * 3_600_000
  }
  return count
}

/**
 * Legs on different intervals do not settle together, and the gap is exploitable
 * in both directions. This returns the hours until both legs have settled at
 * least once — the point from which the pair's realised PnL starts tracking the
 * quoted edge rather than lurching one leg at a time.
 */
export function syncHours(
  longIntervalHours: number,
  shortIntervalHours: number,
  now: number = Date.now(),
): number {
  const a = nextSettlement(longIntervalHours, now)
  const b = nextSettlement(shortIntervalHours, now)
  return (Math.max(a, b) - now) / 3_600_000
}

/* ------------------------------------------------------------------ *
 * Position sizing and risk
 * ------------------------------------------------------------------ */

export interface Position {
  /** Notional per leg. A delta-neutral pair runs this on both sides. */
  notionalUsd: number
  leverage: number
  /** Maintenance margin requirement as a decimal, e.g. 0.005 for 0.5%. */
  maintenanceMargin: number
}

/** Margin tied up across both legs. */
export const marginRequired = (p: Position): number => (p.notionalUsd / p.leverage) * 2

/** Notional working per dollar of margin. The real capital efficiency number. */
export const capitalEfficiency = (p: Position): number =>
  marginRequired(p) > 0 ? (p.notionalUsd * 2) / marginRequired(p) : 0

/**
 * Adverse move, as a decimal of entry price, that takes a leg to liquidation.
 *
 * A delta-neutral book is not risk-free: the legs sit on different venues with
 * separate margin. Price moving against the losing leg can liquidate it while
 * the winning leg's profit is stranded on the other venue. This is the number
 * that decides whether that happens before you can rebalance.
 */
export const liquidationDistance = (p: Position): number =>
  Math.max(0, 1 / p.leverage - p.maintenanceMargin)

/** Funding earned over a window, in dollars, ignoring fees. */
export const fundingPnl = (
  notionalUsd: number,
  grossHourlyBps: number,
  hours: number,
): number => notionalUsd * fromBps(grossHourlyBps) * hours

/** Net dollars after both legs' round-trip fees. */
export const netPnl = (
  notionalUsd: number,
  edge: PairEdge,
  hours: number,
): number => notionalUsd * fromBps(edge.netBpsOverHours(hours))

/* ------------------------------------------------------------------ *
 * Carry, expressed the way people actually quote it
 * ------------------------------------------------------------------ */

/**
 * Carry cost per $1M of notional per day.
 *
 * Positive means the position costs you that much to hold; negative means it
 * pays you. This is the unit the farming conversation is actually conducted in
 * — figures like "$49 per million" or "$70–80 for $1m" — and it is directly
 * comparable to them, unlike an APR.
 *
 * Note the sign flip against `grossHourlyBps`: a positive edge is income, so it
 * shows here as a negative cost.
 */
export const carryPerMillionPerDay = (grossHourlyBps: number): number =>
  -(1_000_000 * fromBps(grossHourlyBps) * 24)

/** Same, over an arbitrary window. */
export const carryPerMillion = (grossHourlyBps: number, hours: number): number =>
  -(1_000_000 * fromBps(grossHourlyBps) * hours)

/**
 * How much open interest a carry budget buys, in OI-dollar-hours.
 *
 * Points accrue to OI held over time, so this — not APR — is the quantity a
 * farmer is actually purchasing with their funding spend. Returns `Infinity`
 * when carry is zero or negative, because at that point the budget is not the
 * binding constraint: margin, depth and venue limits are.
 */
export function oiHoursPerDollar(grossHourlyBps: number): number {
  const costPerOiDollarHour = -fromBps(grossHourlyBps)
  if (costPerOiDollarHour <= 0) return Infinity
  return 1 / costPerOiDollarHour
}

/** True when the pair pays you to hold it — the state worth engineering toward. */
export const isFreeCarry = (grossHourlyBps: number): boolean => grossHourlyBps > 0

/* ------------------------------------------------------------------ *
 * Points economics — the reason this desk exists
 * ------------------------------------------------------------------ */

export interface PointsInput {
  notionalUsd: number
  hoursHeld: number
  /** Net funding + fee result over the window, in dollars. Negative = it cost you. */
  netPnlUsd: number
  /** Points you expect to accrue over the window. */
  pointsAccrued: number
}

export interface PointsEconomics {
  /**
   * Dollars per point. Negative means the position paid you to farm — the
   * position everyone in this game is actually chasing.
   */
  costPerPoint: number | null
  /** Cost per point per million of notional, the figure quoted in public. */
  costPerMillion: number
  /** Break-even point value: above this, the farm was worth doing on PnL alone. */
  breakevenPointValue: number | null
  free: boolean
}

export function pointsEconomics(i: PointsInput): PointsEconomics {
  const cost = -i.netPnlUsd // positive = you paid to be here
  const costPerPoint = i.pointsAccrued > 0 ? cost / i.pointsAccrued : null
  const millions = i.notionalUsd / 1_000_000

  return {
    costPerPoint,
    costPerMillion: millions > 0 ? cost / millions : 0,
    breakevenPointValue: costPerPoint,
    free: cost <= 0,
  }
}

/**
 * What a farm is worth, given a guess at the token.
 *
 * Every input after `pointsAccrued` is a guess and the output inherits that.
 * Point values are set by an FDV that does not exist yet, divided by a
 * denominator that grows every day someone else deposits. Treat the result as a
 * scenario, never as a projection.
 */
export function farmValue(
  pointsAccrued: number,
  assumedPointValueUsd: number,
  netPnlUsd: number,
): { gross: number; net: number; multiple: number | null } {
  const gross = pointsAccrued * assumedPointValueUsd
  const net = gross + netPnlUsd
  const cost = -netPnlUsd
  return { gross, net, multiple: cost > 0 ? gross / cost : null }
}

/* ------------------------------------------------------------------ *
 * Formatting
 * ------------------------------------------------------------------ */

export const fmtPct = (d: number, dp = 3): string => `${(d * 100).toFixed(dp)}%`
export const fmtBps = (bps: number, dp = 2): string => `${bps >= 0 ? '+' : ''}${bps.toFixed(dp)}bp`
export const fmtApr = (d: number): string => `${d >= 0 ? '+' : ''}${(d * 100).toFixed(1)}%`

export const fmtUsd = (n: number, dp = 2): string =>
  `${n < 0 ? '−' : ''}$${Math.abs(n).toLocaleString('en-US', {
    minimumFractionDigits: dp,
    maximumFractionDigits: dp,
  })}`

export function fmtCompactUsd(n: number): string {
  const a = Math.abs(n)
  const sign = n < 0 ? '−' : ''
  if (a >= 1e9) return `${sign}$${(a / 1e9).toFixed(2)}B`
  if (a >= 1e6) return `${sign}$${(a / 1e6).toFixed(2)}M`
  if (a >= 1e3) return `${sign}$${(a / 1e3).toFixed(1)}K`
  return `${sign}$${a.toFixed(0)}`
}

export function fmtDuration(hours: number): string {
  if (!Number.isFinite(hours)) return '—'
  if (hours < 1) return `${Math.round(hours * 60)}m`
  if (hours < 48) return `${hours.toFixed(1)}h`
  return `${(hours / 24).toFixed(1)}d`
}

export function fmtCountdown(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000))
  const h = Math.floor(total / 3600)
  const m = Math.floor((total % 3600) / 60)
  const s = total % 60
  const pad = (n: number) => String(n).padStart(2, '0')
  return h > 0 ? `${pad(h)}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`
}
