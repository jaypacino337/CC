import { Link } from 'react-router-dom'
import { Panel, Reveal, SectionHead } from '../components/Panel'
import {
  CollectorStatus,
  FundingMatrix,
  OiSummary,
  PairRanker,
  PayoutClocks,
} from '../components/DeskViews'
import { DataBanner } from '../components/Chrome'
import type { LoadState } from '../lib/data'
import { VENUES, coverage } from '../lib/venues'
import { classify, isRwa } from '../lib/markets'

/**
 * What the desk actually knows, stated up front.
 *
 * Putting the gaps in the hero rather than burying them is the point: a reader
 * should learn how much of this is pinned down before they read a single rate.
 */
function Coverage() {
  const totals = VENUES.reduce(
    (acc, v) => {
      const c = coverage(v)
      return { known: acc.known + c.known, total: acc.total + c.total }
    },
    { known: 0, total: 0 },
  )
  const verified = VENUES.filter((v) => v.funding.intervalHours.confidence === 'verified').length
  const unknown = VENUES.filter((v) => v.funding.intervalHours.value === null).length

  return (
    <Panel title="Coverage" accent="amber" meta="reviewed 15 Aug 2026">
      <dl style={{ margin: 0 }}>
        <div className="kv">
          <dt>VENUES TRACKED</dt>
          <dd>{VENUES.length}</dd>
        </div>
        <div className="kv">
          <dt>PARAMETERS PINNED</dt>
          <dd>
            {totals.known} / {totals.total}
          </dd>
        </div>
        <div className="kv">
          <dt>INTERVALS VERIFIED</dt>
          <dd>
            {verified} / {VENUES.length}
          </dd>
        </div>
        <div className="kv">
          <dt>INTERVALS UNKNOWN</dt>
          <dd style={{ color: unknown ? 'var(--amber)' : undefined }}>{unknown}</dd>
        </div>
        <div className="kv">
          <dt>ADAPTERS WIRED</dt>
          <dd>2 / {VENUES.length}</dd>
        </div>
      </dl>
      <div style={{ marginTop: 12, fontSize: 11, color: 'var(--fg-faint)', lineHeight: 1.6 }}>
        Compiled from public docs and third-party coverage. None of it confirmed against a live
        account — every figure carries its source on <Link to="/venues">venues</Link>.
      </div>
    </Panel>
  )
}

export default function Desk({ state }: { state: LoadState }) {
  const snapshot = state.status === 'ok' ? state.snapshot : null
  const quotes = snapshot?.quotes ?? []

  const unknownIntervals = VENUES.filter((v) => v.funding.intervalHours.value === null)

  return (
    <div className="shell">
      <section className="hero" style={{ paddingBottom: 0 }}>
        <div className="hero-grid">
          <div>
            <span className="kicker">
              <b>◆</b> {VENUES.length} TOKENLESS VENUES · FUNDING AS COST BASIS
            </span>

            <h1 style={{ maxWidth: '18ch' }}>
              FUNDING <span className="accent">DESK</span>
            </h1>

            <p className="lede">
              loris.tools already covers funding across 25+ established venues. This desk covers
              the six that have no token yet — where funding is not the trade, it is the{' '}
              <strong style={{ color: 'var(--fg-strong)' }}>cost of carrying the position</strong>{' '}
              that farms the airdrop. Run the carry delta-neutral and the question stops being
              &ldquo;what does this pay&rdquo; and becomes &ldquo;what does a point cost me&rdquo;.
            </p>

            <div className="hero-cta">
              <Link className="btn primary" to="/guide">
                Read the playbook
              </Link>
              <Link className="btn" to="/calc">
                Cost-per-point calculator
              </Link>
              <a
                className="btn"
                href="https://loris.tools"
                target="_blank"
                rel="noreferrer noopener"
              >
                loris.tools ↗
              </a>
            </div>
          </div>

          <Coverage />
        </div>
      </section>

      <DataBanner state={state} />

      <Reveal>
        <SectionHead
          index="01"
          title="Settlement clocks"
          sub="funding lands here, not continuously"
        />
        <PayoutClocks />
        {unknownIntervals.length > 0 && (
          <div className="banner info" style={{ marginTop: 12, marginBottom: 0 }}>
            <span className="icon">◆</span>
            <div>
              <b>
                {unknownIntervals.length} of {VENUES.length} venues have no confirmed interval
              </b>
              {unknownIntervals.map((v) => v.name).join(', ')}. Interval is the divisor in every
              APR on this site, so an unconfirmed one is not rounded or assumed — those venues are
              excluded from ranking until someone reads it off the order ticket. See{' '}
              <Link to="/venues">venues</Link>.
            </div>
          </div>
        )}
      </Reveal>

      <Reveal>
        <SectionHead
          index="02"
          title="Funding matrix"
          sub={
            snapshot ? (
              <>
                {quotes.length} quotes · <OiSummary quotes={quotes} />
              </>
            ) : (
              'awaiting collector'
            )
          }
        />
        <Panel title="Market × venue" accent="blue" meta="normalised to hourly" flush>
          {quotes.length ? (
            <FundingMatrix quotes={quotes} />
          ) : (
            <div style={{ padding: 24, color: 'var(--fg-faint)', fontSize: 12 }}>
              Nothing to show. Every rate on this desk comes from the collector snapshot — the
              front end does not generate funding numbers, so an empty collector means an empty
              matrix.
            </div>
          )}
        </Panel>
        <div className="banner info" style={{ marginTop: 12, marginBottom: 0 }}>
          <span className="icon">◆</span>
          <div>
            <b>Reading a cell</b>
            Rates are shown per hour, normalised from each venue&rsquo;s own interval. Positive
            means longs pay shorts, so a green cell is a venue you want to be{' '}
            <strong>short</strong> on. The pair edge is the short leg&rsquo;s rate minus the long
            leg&rsquo;s.
          </div>
        </div>
      </Reveal>

      <Reveal>
        <SectionHead index="03" title="Ranked pairs" sub="long the cheap leg, short the rich one" />
        <Panel title="Best gross edge" accent="green" meta="before slippage" flush>
          <PairRanker quotes={quotes} />
        </Panel>
      </Reveal>

      <Reveal>
        <SectionHead
          index="04"
          title="RWA capacity"
          sub="where the negative carry usually is"
        />
        <Panel
          title="RWA pairs by holdable OI"
          accent="amber"
          meta="sorted by capacity, not by rate"
          flush
        >
          <PairRanker quotes={quotes} sort="capacity" filter={(m) => isRwa(classify(m))} />
        </Panel>
        <div className="banner info" style={{ marginTop: 12, marginBottom: 0 }}>
          <span className="icon">◆</span>
          <div>
            <b>Why this panel is sorted differently</b>
            Points accrue to open interest held over time, so the fattest rate is not the best
            farm — the most OI you can hold at a free or negative carry is. A 3bp/hour edge on a
            market with $200k of depth is worse than 0.8bp/hour on one with $20M. RWA and equity
            perps on these venues carry fewer arbitrageurs than crypto majors, which is why
            negative carry tends to show up here first.{' '}
            <Link to="/guide#rwa">The guide covers the trade-offs</Link> — session gaps and
            weekend risk are real and specific to this class.
          </div>
        </div>
      </Reveal>

      <Reveal>
        <SectionHead index="05" title="Collector" sub="what is and is not wired" />
        <Panel title="Adapter status" accent="amber" flush>
          <CollectorStatus venues={snapshot?.venues ?? []} />
        </Panel>
        <div className="banner info" style={{ marginTop: 12, marginBottom: 0 }}>
          <span className="icon">◆</span>
          <div>
            <b>Half of these adapters are stubs, and the desk says so on purpose</b>
            A venue with no endpoint shows an empty column and a named error rather than a number.{' '}
            <Link to="/automate">Automate</Link> covers how to finish one.
          </div>
        </div>
      </Reveal>
    </div>
  )
}
