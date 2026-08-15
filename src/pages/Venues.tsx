import { Panel, Reveal, SectionHead } from '../components/Panel'
import { ConfBadge, SpecRow } from '../components/Confidence'
import { CONFIDENCE_BLURB, VENUES, coverage, type Confidence } from '../lib/venues'

const ORDER: Confidence[] = ['verified', 'reported', 'conflicting', 'unverified']

export default function Venues() {
  return (
    <div className="shell">
      <div className="section" style={{ marginTop: 28 }}>
        <SectionHead
          index="//"
          title="Venue reference"
          sub="every number carries its source"
        />

        <div className="banner info">
          <span className="icon">◆</span>
          <div>
            <b>How to read the badges</b>
            <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', marginTop: 6 }}>
              {ORDER.map((c) => (
                <span key={c}>
                  <ConfBadge c={c} /> <span style={{ fontSize: 11 }}>{CONFIDENCE_BLURB[c]}</span>
                </span>
              ))}
            </div>
            <div style={{ marginTop: 8 }}>
              Compiled 15 Aug 2026 from public documentation and third-party coverage.{' '}
              <strong>None of it was confirmed against a live account</strong> — venue parameters
              move, and a fee schedule that was right last month can cost you the whole edge this
              month. Re-check before sizing.
            </div>
          </div>
        </div>

        {VENUES.map((v) => {
          const cov = coverage(v)
          return (
            <Reveal key={v.id}>
              <Panel
                title={v.name}
                accent={v.funding.intervalHours.value === null ? 'amber' : 'blue'}
                meta={
                  <span title={`${cov.known} of ${cov.total} parameters pinned down`}>
                    <span className="coverage-bar">
                      <i style={{ width: `${cov.pct * 100}%` }} />
                    </span>{' '}
                    {cov.known}/{cov.total}
                  </span>
                }
              >
                <div className="venue-head">
                  <h3>{v.name}</h3>
                  {v.tokenless && <span className="chip-v reported">PRE-TOKEN</span>}
                </div>
                <div className="venue-sub">
                  {v.chain} · {v.model} ·{' '}
                  <a href={v.url} target="_blank" rel="noreferrer noopener">
                    site ↗
                  </a>{' '}
                  ·{' '}
                  <a href={v.docs} target="_blank" rel="noreferrer noopener">
                    docs ↗
                  </a>
                </div>

                <div style={{ marginTop: 14 }}>
                  <SpecRow
                    label="Interval"
                    fact={v.funding.intervalHours}
                    render={(h) => `${h} hour${h === 1 ? '' : 's'}`}
                  />
                  <SpecRow label="Settlement" fact={v.funding.settlement} />
                  <SpecRow label="Formula" fact={v.funding.formula} />
                  <SpecRow label="Cap" fact={v.funding.cap} />
                  <SpecRow label="Interest rate" fact={v.funding.interestRate} />
                  <SpecRow label="Maker" fact={v.fees.makerBps} render={(b) => `${b} bps`} />
                  <SpecRow label="Taker" fact={v.fees.takerBps} render={(b) => `${b} bps`} />
                  <SpecRow
                    label="Points live"
                    fact={v.points.live}
                    render={(b) => (b ? 'yes' : 'no')}
                  />
                  <SpecRow label="Points schedule" fact={v.points.schedule} />
                  <SpecRow label="Points mechanics" fact={v.points.mechanics} />
                  <SpecRow label="API base" fact={v.api.base} />
                  <SpecRow label="Funding history" fact={v.api.fundingHistory} />
                  <SpecRow label="Rate limit" fact={v.api.rateLimit} />
                  <SpecRow label="Markets" fact={v.markets} render={(n) => `${n}`} />
                </div>

                {v.notes.length > 0 && (
                  <div style={{ marginTop: 16 }}>
                    <div
                      style={{
                        fontSize: 10.5,
                        letterSpacing: '.12em',
                        color: 'var(--fg-faint)',
                        textTransform: 'uppercase',
                        marginBottom: 8,
                      }}
                    >
                      Desk notes
                    </div>
                    <ul className="prose" style={{ paddingLeft: 18, margin: 0 }}>
                      {v.notes.map((n, i) => (
                        <li key={i} style={{ fontSize: 12, color: 'var(--fg-dim)' }}>
                          {n}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </Panel>
            </Reveal>
          )
        })}
      </div>
    </div>
  )
}
