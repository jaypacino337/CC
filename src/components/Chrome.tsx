import { useState } from 'react'
import { Link, NavLink } from 'react-router-dom'
import { isSampleMode, type LoadState } from '../lib/data'
import { VENUES } from '../lib/venues'

const NAV = [
  { to: '/', label: 'DESK', end: true },
  { to: '/venues', label: 'VENUES', end: false },
  { to: '/calc', label: 'CALC', end: false },
  { to: '/guide', label: 'GUIDE', end: false },
  { to: '/automate', label: 'AUTOMATE', end: false },
]

export function Logo({ size = 22 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
      <rect x="1" y="1" width="30" height="30" rx="4" fill="none" stroke="var(--line-2)" />
      {/* two legs, opposite signs — the whole idea in one glyph */}
      <path d="M7 21 L13 21 L13 10" stroke="var(--green)" strokeWidth="2" fill="none" />
      <path d="M25 11 L19 11 L19 22" stroke="var(--red)" strokeWidth="2" fill="none" />
    </svg>
  )
}

export function TopBar() {
  const [open, setOpen] = useState(false)
  return (
    <header className="topbar">
      <div className="shell topbar-in">
        <Link to="/" className="brand" onClick={() => setOpen(false)}>
          <Logo />
          <span>FUNDING&nbsp;DESK</span>
          <span className="tick">TOKENLESS</span>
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
          {NAV.map((l) => (
            <NavLink
              key={l.to}
              to={l.to}
              end={l.end}
              className={({ isActive }) => (isActive ? 'on' : '')}
              onClick={() => setOpen(false)}
            >
              {l.label}
            </NavLink>
          ))}
          <a href="https://loris.tools" target="_blank" rel="noreferrer noopener">
            LORIS.TOOLS ↗
          </a>
        </nav>
      </div>
    </header>
  )
}

/** Ticker shows what the desk covers — never a funding number it does not have. */
export function Tape() {
  const row = VENUES.map((v) => (
    <span key={v.id}>
      <i>{v.name.toUpperCase()}</i>{' '}
      <b>
        {v.funding.intervalHours.value === null
          ? 'INTERVAL UNKNOWN'
          : `${v.funding.intervalHours.value}H FUNDING`}
      </b>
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

export function StatusBar({ state }: { state: LoadState }) {
  const status =
    state.status === 'loading'
      ? 'READING SNAPSHOT'
      : state.status === 'no-data'
        ? 'NO DATA'
        : state.stale
          ? 'STALE'
          : 'LIVE'

  return (
    <footer className="statusbar">
      <div className="shell statusbar-in">
        <span>LORIS FUNDING DESK</span>
        <span className="sep">│</span>
        <span>{VENUES.length} TOKENLESS VENUES</span>
        <span className="sep">│</span>
        <span>SNAPSHOT {status}</span>
        {isSampleMode() && (
          <>
            <span className="sep">│</span>
            <span style={{ color: 'var(--red-hi)' }}>SAMPLE MODE</span>
          </>
        )}
        <span className="right">
          <a href="https://loris.tools" target="_blank" rel="noreferrer noopener">
            LORIS.TOOLS
          </a>
          <a href="https://loris.tools/funding/historical" target="_blank" rel="noreferrer noopener">
            HISTORICAL
          </a>
        </span>
      </div>
      <div className="shell" style={{ marginTop: 8 }}>
        <span style={{ color: 'var(--fg-faint)', fontSize: 10.5 }}>
          Not financial advice. Funding rates change without warning, delta-neutral is not
          risk-free, and every venue parameter on this site should be checked against the venue
          before you size anything on it.
        </span>
      </div>
    </footer>
  )
}

/** The one component that decides whether the reader trusts a number. */
export function DataBanner({ state }: { state: LoadState }) {
  if (isSampleMode()) {
    return (
      <div className="banner err">
        <span className="icon">■</span>
        <div>
          <b>SAMPLE DATA — every figure below is invented</b>
          These numbers exist so the layout can be reviewed without a running collector. They are
          not quotes and no venue published them. Drop the <code>?sample=1</code> parameter to see
          the real snapshot state.
        </div>
      </div>
    )
  }

  if (state.status === 'loading') return null

  if (state.status === 'no-data') {
    return (
      <div className="banner warn">
        <span className="icon">▲</span>
        <div>
          <b>No funding data — the desk is showing nothing rather than something plausible</b>
          {state.reason} Run <code>node collector/index.mjs</code> to write a snapshot. Until then
          the matrix, the pair ranking and the calculator's rate presets stay empty on purpose.
        </div>
      </div>
    )
  }

  if (state.stale) {
    const mins = Math.round(state.ageMs / 60_000)
    return (
      <div className="banner warn">
        <span className="icon">▲</span>
        <div>
          <b>Snapshot is {mins} minutes old</b>
          Funding moves faster than this. Check that the collector is still running before trading
          off these rates.
        </div>
      </div>
    )
  }

  return null
}
