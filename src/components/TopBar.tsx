import { useState } from 'react'
import { NavLink, Link } from 'react-router-dom'
import { Logo } from './Logo'
import { TOKEN } from '../lib/config'
import { fmtClock, fmtCompact, fmtInt, fmtSol } from '../lib/protocol'
import { useCountdown, useStats } from '../lib/useProtocol'

const LINKS = [
  { to: '/', label: 'TERMINAL', end: true },
  { to: '/scan', label: 'CAT SCAN', end: false },
  { to: '/pro', label: 'PRO', end: false, pro: true },
]

export function TopBar() {
  const [open, setOpen] = useState(false)

  return (
    <header className="topbar">
      <div className="shell topbar-in">
        <Link to="/" className="brand" onClick={() => setOpen(false)}>
          <Logo />
          <span>CAT&nbsp;TERMINAL</span>
          <span className="tick">${TOKEN.symbol}</span>
        </Link>

        <button
          className="burger"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          aria-label="Toggle navigation"
        >
          {open ? '×' : '≡'}
        </button>

        <nav className={`nav${open ? ' open' : ''}`}>
          {LINKS.map((l) => (
            <NavLink
              key={l.to}
              to={l.to}
              end={l.end}
              className={({ isActive }) =>
                `${l.pro ? 'pro ' : ''}${isActive ? 'on' : ''}`.trim()
              }
              onClick={() => setOpen(false)}
            >
              {l.label}
            </NavLink>
          ))}
          <span className="live">
            <span className="dot" />
            LIVE
          </span>
        </nav>
      </div>
    </header>
  )
}

export function Tape() {
  const st = useStats()
  const { ms } = useCountdown()

  const items: Array<[string, string]> = [
    ['NEXT DROP', fmtClock(ms)],
    ['CYCLE', `#${fmtInt(st.cycle)}`],
    ['AIRDROPS', fmtInt(st.totalAirdrops)],
    ['SOL PAID', fmtSol(st.totalSol, 2)],
    ['AVG / CYCLE', `${fmtSol(st.avgPerAirdrop)} SOL`],
    ['SCANNED', fmtInt(st.totalScanned)],
    ['REJECTED', `${(st.rejectRate * 100).toFixed(1)}%`],
    ['HOLDERS', fmtInt(st.holders)],
    [`${TOKEN.reserve} RESERVE`, fmtCompact(st.catHeld)],
    ['MANDATE', 'CATS ONLY'],
  ]

  const row = items.map(([k, v], i) => (
    <span key={`${k}-${i}`}>
      <i>{k}</i> <b>{v}</b>
    </span>
  ))

  return (
    <div className="tape" aria-hidden="true">
      <div className="tape-track">
        {row}
        {row}
      </div>
    </div>
  )
}
