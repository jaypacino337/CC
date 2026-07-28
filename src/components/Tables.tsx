import { LINKS } from '../lib/config'
import {
  fmtAgo,
  fmtCompact,
  fmtInt,
  fmtSol,
  fmtTime,
  shortSig,
  type Airdrop,
  type Scan,
} from '../lib/protocol'

const explorer = (sig: string) => `${LINKS.explorer}/tx/${sig}`

function Sig({ sig }: { sig: string }) {
  return (
    <a
      className="mono-sig"
      href={explorer(sig)}
      target="_blank"
      rel="noreferrer noopener"
      title={sig}
    >
      {shortSig(sig)}
    </a>
  )
}

function Score({ n }: { n: number }) {
  const cls = n >= 80 ? 'hi' : n >= 45 ? 'mid' : ''
  return (
    <span className={`score ${cls}`}>
      <span className="bar">
        <i style={{ width: `${n}%` }} />
      </span>
      <span className={n >= 80 ? 'strong' : 'dim'}>{n}</span>
    </span>
  )
}

export function ScanTable({ scans, showReason = true }: { scans: Scan[]; showReason?: boolean }) {
  return (
    <div className="table-wrap">
      <table className="log">
        <thead>
          <tr>
            <th>Time</th>
            <th>Token</th>
            <th>Class</th>
            <th>Cat score</th>
            <th className="num">Liquidity</th>
            <th className="num">Mcap</th>
            <th>Verdict</th>
            {showReason && <th>Mr. CAT&rsquo;s note</th>}
            <th>Tx</th>
          </tr>
        </thead>
        <tbody>
          {scans.map((s) => (
            <tr key={s.id}>
              <td className="dim">{fmtTime(s.ts)}</td>
              <td>
                <span className="strong">{s.symbol}</span>
                <div className="dim" style={{ fontSize: 10.5 }}>
                  {s.name}
                </div>
              </td>
              <td className={s.species.startsWith('FELINE') ? '' : 'dim'}>{s.species}</td>
              <td>
                <Score n={s.catScore} />
              </td>
              <td className="num dim">${fmtCompact(s.liquidity)}</td>
              <td className="num dim">${fmtCompact(s.marketCap)}</td>
              <td>
                <span className={`chip-v ${s.verdict}`}>{s.verdict}</span>
              </td>
              {showReason && (
                <td className="dim" style={{ maxWidth: 280 }}>
                  {s.reason}
                </td>
              )}
              <td>
                <Sig sig={s.sig} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export function AirdropTable({ drops, now }: { drops: Airdrop[]; now: number }) {
  return (
    <div className="table-wrap">
      <table className="log">
        <thead>
          <tr>
            <th>Cycle</th>
            <th>Settled</th>
            <th className="num">SOL distributed</th>
            <th className="num">Recipients</th>
            <th className="num">Per holder</th>
            <th className="num">CAT acquired</th>
            <th>Status</th>
            <th>Tx</th>
          </tr>
        </thead>
        <tbody>
          {drops.map((d) => (
            <tr key={d.cycle}>
              <td className="dim">#{fmtInt(d.cycle)}</td>
              <td>
                <span>{fmtTime(d.ts)}</span>
                <div className="dim" style={{ fontSize: 10.5 }}>
                  {fmtAgo(d.ts, now)}
                </div>
              </td>
              <td className="num strong">{fmtSol(d.sol)}</td>
              <td className="num dim">{fmtInt(d.recipients)}</td>
              <td className="num dim">{d.perHolder.toFixed(6)}</td>
              <td className="num dim">{fmtCompact(d.catAcquired)}</td>
              <td>
                <span className="chip-v ACQUIRED">SETTLED</span>
              </td>
              <td>
                <Sig sig={d.sig} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
