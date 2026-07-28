import { LINKS, PROTOCOL, TOKEN } from '../lib/config'
import { fmtInt, shortSig } from '../lib/protocol'
import { useStats } from '../lib/useProtocol'

export function StatusBar() {
  const st = useStats()
  const days = Math.floor(st.uptimeHours / 24)
  const hours = Math.floor(st.uptimeHours % 24)

  return (
    <footer className="statusbar">
      <div className="shell statusbar-in">
        <span>
          {TOKEN.name} — ${TOKEN.symbol}
        </span>
        <span className="sep">│</span>
        <span>
          UPTIME {days}d {hours}h
        </span>
        <span className="sep">│</span>
        <span>CYCLE #{fmtInt(st.cycle)}</span>
        <span className="sep">│</span>
        <span title={PROTOCOL.treasury}>TREASURY {shortSig(PROTOCOL.treasury)}</span>

        <span className="right">
          <a href={LINKS.x} target="_blank" rel="noreferrer noopener">
            X
          </a>
          <a href={LINKS.telegram} target="_blank" rel="noreferrer noopener">
            TELEGRAM
          </a>
          <a href={LINKS.chart} target="_blank" rel="noreferrer noopener">
            CHART
          </a>
        </span>
      </div>
      <div className="shell" style={{ marginTop: 8 }}>
        <span style={{ color: 'var(--fg-faint)', fontSize: 10.5 }}>
          Not financial advice. $CSTR is a memecoin. Distributions depend on trading activity and
          are never guaranteed. Verify every signature yourself.
        </span>
      </div>
    </footer>
  )
}
