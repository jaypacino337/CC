import { useMemo, useState } from 'react'
import { Panel, SectionHead } from '../components/Panel'
import { AirdropTable, ScanTable } from '../components/Tables'
import { TOKEN } from '../lib/config'
import { fmtCompact, fmtInt, fmtSol, type Verdict } from '../lib/protocol'
import { useAirdrops, useNow, useScans, useStats } from '../lib/useProtocol'

type Tab = 'scans' | 'airdrops'
type Filter = 'ALL' | Verdict

const FILTERS: Filter[] = ['ALL', 'ACQUIRED', 'WATCH', 'REJECTED']

export default function CatScan() {
  const [tab, setTab] = useState<Tab>('scans')
  const [filter, setFilter] = useState<Filter>('ALL')
  const [query, setQuery] = useState('')
  const [limit, setLimit] = useState(60)

  const st = useStats()
  const now = useNow(5000)
  // Over-fetch so filtering still has something to show.
  const allScans = useScans(Math.max(limit * 4, 240))
  const allDrops = useAirdrops(limit)

  const scans = useMemo(() => {
    const q = query.trim().toUpperCase()
    return allScans
      .filter((s) => (filter === 'ALL' ? true : s.verdict === filter))
      .filter((s) => (q ? s.symbol.includes(q) || s.name.toUpperCase().includes(q) : true))
      .slice(0, limit)
  }, [allScans, filter, query, limit])

  return (
    <div className="shell">
      <div className="section" style={{ marginTop: 28 }}>
        <SectionHead
          index="//"
          title="CAT SCAN"
          sub="every verdict and every distribution, on the record"
        />

        <div className="stats">
          <div className="tile">
            <div className="label">Screened</div>
            <div className="val">{fmtInt(st.totalScanned)}</div>
            <div className="note">candidates, all time</div>
          </div>
          <div className="tile red">
            <div className="label">Rejected</div>
            <div className="val">
              {(st.rejectRate * 100).toFixed(1)}
              <small>%</small>
            </div>
            <div className="note">{fmtInt(st.rejected)} were not cats</div>
          </div>
          <div className="tile green">
            <div className="label">Airdrops settled</div>
            <div className="val">{fmtInt(st.totalAirdrops)}</div>
            <div className="note">{fmtSol(st.totalSol, 2)} SOL distributed</div>
          </div>
          <div className="tile amber">
            <div className="label">{TOKEN.reserve} reserve</div>
            <div className="val">{fmtCompact(st.catHeld)}</div>
            <div className="note">acquired, never sold</div>
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            gap: 8,
            flexWrap: 'wrap',
            alignItems: 'center',
            margin: '18px 0 12px',
          }}
        >
          <button
            className={`btn sm${tab === 'scans' ? ' primary' : ''}`}
            onClick={() => setTab('scans')}
          >
            Screener log
          </button>
          <button
            className={`btn sm${tab === 'airdrops' ? ' primary' : ''}`}
            onClick={() => setTab('airdrops')}
          >
            Airdrop log
          </button>

          {tab === 'scans' && (
            <>
              <span style={{ width: 12 }} />
              {FILTERS.map((f) => (
                <button
                  key={f}
                  className={`chip${filter === f ? ' on' : ''}`}
                  style={
                    filter === f
                      ? { color: 'var(--blue-hi)', borderColor: 'rgba(59,130,246,.45)' }
                      : undefined
                  }
                  onClick={() => setFilter(f)}
                >
                  {f}
                </button>
              ))}
              <input
                className="input"
                style={{ maxWidth: 240, marginLeft: 'auto', padding: '6px 10px' }}
                placeholder="search ticker…"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                spellCheck={false}
              />
            </>
          )}
        </div>

        {tab === 'scans' ? (
          <Panel
            title="Screener log"
            accent="red"
            meta={`${scans.length} shown · newest first`}
            flush
          >
            {scans.length ? (
              <ScanTable scans={scans} />
            ) : (
              <div style={{ padding: 24, color: 'var(--fg-faint)' }}>
                Nothing matches that. Mr. CAT has not seen it.
              </div>
            )}
          </Panel>
        ) : (
          <Panel
            title="Airdrop log"
            accent="green"
            meta={`${allDrops.length} shown · newest first`}
            flush
          >
            <AirdropTable drops={allDrops} now={now} />
          </Panel>
        )}

        <div style={{ marginTop: 14, display: 'flex', gap: 10, alignItems: 'center' }}>
          <button className="btn" onClick={() => setLimit((n) => n + 60)}>
            Load more
          </button>
          <span style={{ color: 'var(--fg-faint)', fontSize: 11 }}>
            Showing the most recent {tab === 'scans' ? scans.length : allDrops.length} records.
            Older history is paged from the indexer.
          </span>
        </div>
      </div>
    </div>
  )
}
