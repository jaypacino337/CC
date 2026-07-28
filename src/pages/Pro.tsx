import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { MrCat } from '../components/MrCat'
import { Panel, SectionHead } from '../components/Panel'
import { LINKS, PROTOCOL, TOKEN } from '../lib/config'
import {
  cycleAt,
  cycleTime,
  fmtCompact,
  fmtInt,
  fmtSol,
  fmtTime,
  scansForCycle,
  shortSig,
} from '../lib/protocol'
import { useAirdrops, useNow, useStats } from '../lib/useProtocol'
import { clear, isDemoGate, load, verifyHolder, type HolderState } from '../lib/holder'
import { ScanTable } from '../components/Tables'

export default function Pro() {
  const [holder, setHolder] = useState<HolderState | null>(() => load())
  const [address, setAddress] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setBusy(true)
    try {
      setHolder(await verifyHolder(address))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Verification failed.')
    } finally {
      setBusy(false)
    }
  }

  if (holder?.verified) return <ProDesk holder={holder} onExit={() => (clear(), setHolder(null))} />

  return (
    <div className="shell">
      <div className="section" style={{ marginTop: 28 }}>
        <SectionHead index="//" title="CAT TERMINAL PRO" sub="holders only" />

        <div className="grid-2">
          <Panel title="Access" accent="amber">
            <p>
              PRO is the holder side of the desk. It opens at{' '}
              <b className="strong">
                {fmtCompact(PROTOCOL.premiumThreshold)} ${TOKEN.symbol}
              </b>
              .
            </p>
            <p style={{ color: 'var(--fg-dim)' }}>
              Paste the address holding your ${TOKEN.symbol}. The balance is read from chain — this
              is a read-only lookup. You are never asked to connect, sign, or approve anything, and
              nothing on this site can move your funds.
            </p>

            <form className="field" onSubmit={submit} style={{ marginTop: 14 }}>
              <input
                className="input"
                placeholder="your Solana address…"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                spellCheck={false}
                autoComplete="off"
              />
              <button className="btn primary" disabled={busy || !address.trim()}>
                {busy ? 'Checking…' : 'Verify'}
              </button>
            </form>

            {error && (
              <div className="callout err" style={{ marginTop: 12 }}>
                {error}
              </div>
            )}

            {holder && !holder.verified && (
              <div className="callout warn" style={{ marginTop: 12 }}>
                <b>Below the threshold.</b> {shortSig(holder.address)} holds{' '}
                {fmtInt(holder.balance)} ${TOKEN.symbol}. PRO opens at{' '}
                {fmtInt(PROTOCOL.premiumThreshold)}. You are {fmtInt(PROTOCOL.premiumThreshold - holder.balance)}{' '}
                short.{' '}
                <a href={LINKS.chart} target="_blank" rel="noreferrer noopener">
                  Top up
                </a>
                , then check again.
              </div>
            )}

            {isDemoGate && (
              <div className="callout" style={{ marginTop: 12 }}>
                <b>Demo gate.</b> No RPC is configured, so this build returns a stand-in balance
                instead of reading the chain. Set <code>VITE_RPC_URL</code> and{' '}
                <code>VITE_CSTR_MINT</code> to switch it to a real balance check.
              </div>
            )}
          </Panel>

          <Panel title="What PRO opens" accent="blue" flush>
            <ol className="rules" style={{ padding: '4px 14px' }}>
              <li>
                <div>
                  <b>Pre-print screener</b>
                  <span>
                    Candidates in the cycle currently being worked, before they publish to CAT SCAN.
                  </span>
                </div>
              </li>
              <li>
                <div>
                  <b>Mr. CAT, unmuzzled</b>
                  <span>
                    Full reasoning on any fill or rejection, sizing logic included. He is franker in
                    here.
                  </span>
                </div>
              </li>
              <li>
                <div>
                  <b>Your distribution history</b>
                  <span>Every cycle you were paid on, per-cycle, with running totals.</span>
                </div>
              </li>
              <li>
                <div>
                  <b>Reserve flow</b>
                  <span>{TOKEN.reserve} in and SOL out, cycle by cycle, before the public tape.</span>
                </div>
              </li>
              <li>
                <div>
                  <b>Settlement alerts</b>
                  <span>A heads-up before each cycle settles, so you can watch it land.</span>
                </div>
              </li>
            </ol>
          </Panel>
        </div>

        <LockedPreview />

        <div className="callout" style={{ marginTop: 12 }}>
          Not a holder yet? The public terminal is complete and free — the countdown, the screener
          feed, the full airdrop log, and Mr. CAT himself are all on the{' '}
          <Link to="/">main desk</Link>.
        </div>
      </div>
    </div>
  )
}

/** A blurred look at the pre-print feed, so the gate shows what it is gating. */
function LockedPreview() {
  const now = useNow(10_000)
  const cycle = cycleAt(now)
  const rows = useMemo(() => scansForCycle(cycle + 1).slice(0, 5), [cycle])

  return (
    <div style={{ marginTop: 18 }}>
      <Panel
        title="Pre-print screener"
        accent="amber"
        meta={`CYCLE #${fmtInt(cycle + 1)} · LOCKED`}
        flush
        className="locked"
      >
        <div className="blurred">
          <ScanTable scans={rows} />
        </div>
        <div className="lock">
          <span className="tag">◆ HOLDERS ONLY</span>
          <p>
            The next cycle&rsquo;s candidates, with Mr. CAT&rsquo;s reasoning, roughly ten minutes
            before they reach CAT SCAN. Verify {fmtCompact(PROTOCOL.premiumThreshold)} $
            {TOKEN.symbol} to unlock.
          </p>
        </div>
      </Panel>
    </div>
  )
}

/* ------------------------------------------------------------------ *
 * Unlocked desk
 * ------------------------------------------------------------------ */

function ProDesk({ holder, onExit }: { holder: HolderState; onExit: () => void }) {
  const st = useStats()
  const now = useNow(5000)
  const drops = useAirdrops(12)

  // Pro sees the cycle in flight, including prints that have not published yet.
  const cycle = cycleAt(now)
  const preprint = useMemo(() => scansForCycle(cycle).filter((s) => s.ts > now), [cycle, now])

  const share = holder.balance / TOKEN.supply
  const mine = drops.map((d) => ({ ...d, mine: d.sol * share }))
  const minedTotal = mine.reduce((a, b) => a + b.mine, 0)

  useEffect(() => {
    document.title = `PRO — ${TOKEN.product}`
    return () => {
      document.title = `${TOKEN.product} — $${TOKEN.symbol}`
    }
  }, [])

  return (
    <div className="shell">
      <div className="section" style={{ marginTop: 28 }}>
        <SectionHead index="//" title="CAT TERMINAL PRO" sub="access granted" />

        <div className="stats">
          <div className="tile amber">
            <div className="label">Wallet</div>
            <div className="val" style={{ fontSize: 15 }}>
              {shortSig(holder.address)}
            </div>
            <div className="note">{holder.onChain ? 'verified on-chain' : 'demo gate'}</div>
          </div>
          <div className="tile">
            <div className="label">Balance</div>
            <div className="val">{fmtCompact(holder.balance)}</div>
            <div className="note">${TOKEN.symbol}</div>
          </div>
          <div className="tile green">
            <div className="label">Supply share</div>
            <div className="val">
              {(share * 100).toFixed(4)}
              <small>%</small>
            </div>
            <div className="note">pro rata weight per cycle</div>
          </div>
          <div className="tile red">
            <div className="label">Est. next cycle</div>
            <div className="val">{(st.lastAirdrop.sol * share).toFixed(6)}</div>
            <div className="note">SOL, at last cycle&rsquo;s volume</div>
          </div>
        </div>

        <div className="grid-2" style={{ marginTop: 18 }}>
          <MrCat
            tall
            title="Mr. CAT — PRO channel"
            intro={`PRO channel open for ${shortSig(holder.address)}. Ask about sizing, rejections, or the reserve.`}
          />

          <Panel
            title="Reserve flow"
            accent="green"
            meta={`${TOKEN.reserve} IN · SOL OUT`}
            flush
          >
            <div style={{ maxHeight: 470, overflowY: 'auto' }}>
              <div className="table-wrap">
                <table className="log" style={{ minWidth: 0 }}>
                  <thead>
                    <tr>
                      <th>Cycle</th>
                      <th className="num">{TOKEN.reserve} in</th>
                      <th className="num">SOL out</th>
                      <th className="num">Ratio</th>
                    </tr>
                  </thead>
                  <tbody>
                    {drops.map((d) => (
                      <tr key={d.cycle}>
                        <td className="dim">#{fmtInt(d.cycle)}</td>
                        <td className="num strong">+{fmtCompact(d.catAcquired)}</td>
                        <td className="num dim">−{fmtSol(d.sol)}</td>
                        <td className="num dim">
                          {(d.catAcquired / 1000 / d.sol).toFixed(0)}K/SOL
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </Panel>
        </div>

        <div style={{ marginTop: 18 }}>
          <Panel
            title="Pre-print screener"
            accent="amber"
            meta={`CYCLE #${fmtInt(cycle)} · IN FLIGHT · ${preprint.length} PENDING`}
            flush
          >
            {preprint.length ? (
              <ScanTable scans={preprint} />
            ) : (
              <div style={{ padding: 24, color: 'var(--fg-faint)' }}>
                Cycle #{fmtInt(cycle)} has fully published to CAT SCAN. The next batch starts
                printing at {fmtTime(cycleTime(cycle + 1))}.
              </div>
            )}
          </Panel>
        </div>

        <div className="section">
          <SectionHead index="//" title="Your distributions" sub="last 12 cycles" />
          <Panel
            title="Per-cycle settlement"
            accent="green"
            meta={`${minedTotal.toFixed(6)} SOL over 12 cycles`}
            flush
          >
            <div className="table-wrap">
              <table className="log">
                <thead>
                  <tr>
                    <th>Cycle</th>
                    <th>Settled</th>
                    <th className="num">Cycle total</th>
                    <th className="num">Your share</th>
                    <th className="num">Recipients</th>
                    <th>Tx</th>
                  </tr>
                </thead>
                <tbody>
                  {mine.map((d) => (
                    <tr key={d.cycle}>
                      <td className="dim">#{fmtInt(d.cycle)}</td>
                      <td>{fmtTime(d.ts)}</td>
                      <td className="num dim">{fmtSol(d.sol)}</td>
                      <td className="num strong">{d.mine.toFixed(6)}</td>
                      <td className="num dim">{fmtInt(d.recipients)}</td>
                      <td>
                        <a
                          className="mono-sig"
                          href={`${LINKS.explorer}/tx/${d.sig}`}
                          target="_blank"
                          rel="noreferrer noopener"
                        >
                          {shortSig(d.sig)}
                        </a>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Panel>

          {!holder.onChain && (
            <div className="callout warn" style={{ marginTop: 12 }}>
              <b>Demo figures.</b> This build has no RPC configured, so balances and per-wallet
              shares are simulated. Wire <code>VITE_RPC_URL</code> to read real distributions.
            </div>
          )}

          <div style={{ marginTop: 14 }}>
            <button className="btn danger" onClick={onExit}>
              Sign out of PRO
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
