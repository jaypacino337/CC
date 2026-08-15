import { Link } from 'react-router-dom'
import { Panel, SectionHead } from '../components/Panel'
import { CollectorStatus } from '../components/DeskViews'
import type { LoadState } from '../lib/data'

export default function Automate({ state }: { state: LoadState }) {
  const snapshot = state.status === 'ok' ? state.snapshot : null

  return (
    <div className="shell">
      <div className="section" style={{ marginTop: 28 }}>
        <SectionHead index="//" title="Automation" sub="data pipeline, scheduling, adapters" />

        <div className="grid-2">
          <Panel title="How the data flows" accent="blue">
            <div className="prose">
              <pre style={{ marginBottom: 0 }}>
                <code>{`venue APIs
    │
    ▼
collector/index.mjs        node, on a schedule
    │  adapters/*.mjs
    ▼
public/data/funding.json   one static snapshot
    │
    ▼
the desk                   fetch + poll, no keys`}</code>
              </pre>
              <p style={{ marginTop: 12, marginBottom: 0 }}>
                The browser never calls a venue directly. That is deliberate — direct calls would
                mean CORS failures, a rate limit shared across every visitor, and any future API key
                sitting in client-side JavaScript. One collector, one snapshot, many readers.
              </p>
            </div>
          </Panel>

          <Panel title="Run it" accent="green">
            <div className="prose">
              <pre>
                <code>{`node collector/index.mjs
node collector/index.mjs --out /tmp/snap.json`}</code>
              </pre>
              <p>
                Exit code is 0 when at least one adapter produced quotes and 1 when they all failed.
                On total failure it still writes a snapshot with{' '}
                <code>generatedAt: null</code> so the desk shows NO DATA rather than serving
                yesterday&rsquo;s rates as though they were current.
              </p>
              <p style={{ marginBottom: 0 }}>
                Five minutes is a sensible floor. Hourly-settling venues do not reprice fast enough
                to need more, and Variational&rsquo;s limit is 10 requests per 10 seconds.
              </p>
            </div>
          </Panel>
        </div>

        <div style={{ marginTop: 18 }}>
          <Panel title="Adapter status" accent="amber" flush>
            <CollectorStatus venues={snapshot?.venues ?? []} />
          </Panel>
        </div>

        <div style={{ marginTop: 18 }}>
          <Panel title="Finishing a stub adapter" accent="blue">
            <div className="prose" style={{ maxWidth: 'none' }}>
              <p>
                Four of the six adapters are stubs. Each throws a named error that the runner records
                and this page displays — an empty column labelled &ldquo;needs endpoint&rdquo; is
                useful, a column of invented numbers is worse than no column at all.
              </p>
              <p>Export three things and it is wired:</p>
              <pre>
                <code>{`export const id = 'venue'
export const intervalHours = 1     // null if genuinely unknown — never guess

export async function fetchQuotes() {
  const res = await getJson(\`\${BASE}/markets\`)
  return res.map((m) => ({
    venueId: id,
    market: m.symbol,
    ratePerInterval: Number(m.funding_rate),  // venue's own number, unmodified
    intervalHours,
    observedAt: Date.now(),
    openInterestUsd: null,
  }))
}`}</code>
              </pre>
              <p>
                <strong>
                  Return the venue&rsquo;s published rate exactly as published, per interval.
                </strong>{' '}
                Normalisation happens once, in <code>src/lib/funding.ts</code>. Adapters that
                helpfully pre-annualise are the most common source of an eight-fold error, and it is
                silent — everything still renders, it is just all wrong.
              </p>

              <h4>Where to start on each</h4>
              <table>
                <thead>
                  <tr>
                    <th>Venue</th>
                    <th>Lead</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td>
                      <strong>Perpl</strong>
                    </td>
                    <td>
                      <code>github.com/PerplFoundation/api-docs</code> — <code>/v1/pub/context</code>{' '}
                      returns markets and tokens, likely the entry point.
                    </td>
                  </tr>
                  <tr>
                    <td>
                      <strong>Phoenix</strong>
                    </td>
                    <td>
                      <code>docs.phoenix.trade</code>. Settles on-chain, so a Solana RPC read is a
                      viable fallback. loris.tools already publishes Phoenix funding — reconcile
                      against it rather than trusting a fresh adapter alone.
                    </td>
                  </tr>
                  <tr>
                    <td>
                      <strong>Ondo</strong>
                    </td>
                    <td>
                      Interval genuinely unknown — read the order ticket before coding anything.
                      Also record whether the underlying session was open.
                    </td>
                  </tr>
                  <tr>
                    <td>
                      <strong>Arcus</strong>
                    </td>
                    <td>
                      Robinhood Chain. Maker rebates settle in epochs, so store the epoch alongside
                      each quote — realised fees are not knowable at fill time.
                    </td>
                  </tr>
                </tbody>
              </table>

              <h4>Scheduling</h4>
              <pre>
                <code>{`*/5 * * * *  cd /srv/desk && node collector/index.mjs`}</code>
              </pre>
              <ul>
                <li>
                  <strong>GitHub Action</strong> on a <code>schedule:</code> trigger that commits
                  the JSON. Free, and the commit history becomes your backfill for free too.
                </li>
                <li>
                  <strong>Serverless cron</strong> writing to object storage, with the desk reading
                  that URL instead of <code>/data/</code>.
                </li>
                <li>
                  <strong>A box you already own.</strong> Plain cron. Least moving parts.
                </li>
              </ul>

              <h4>Backfill</h4>
              <p style={{ marginBottom: 0 }}>
                Pacifica&rsquo;s history endpoint pages 4,000 rows — about 166 days at hourly
                intervals. <code>fetchHistory(symbol, limit)</code> in{' '}
                <code>adapters/pacifica.mjs</code> returns <code>{'{ ts, rate }[]'}</code> ready to
                write. The other venues need their history paths mapped first; where none exists,
                the only route is accumulating your own snapshots, which is a good reason to start
                the collector running before you need the data. See{' '}
                <Link to="/guide">the guide</Link> on what to measure once you have it.
              </p>
            </div>
          </Panel>
        </div>
      </div>
    </div>
  )
}
