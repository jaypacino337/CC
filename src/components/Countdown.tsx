import { PROTOCOL, TOKEN } from '../lib/config'
import { fmtClock, fmtInt, fmtSol, fmtTime } from '../lib/protocol'
import { useCountdown, useStats } from '../lib/useProtocol'
import { Panel } from './Panel'

export function Countdown() {
  const { ms, progress } = useCountdown()
  const st = useStats()
  const imminent = ms < 60_000

  return (
    <Panel
      title="Next distribution"
      accent={imminent ? 'red' : 'blue'}
      meta={`CYCLE #${fmtInt(st.cycle)}`}
      className="countdown"
    >
      <div className={`clock${imminent ? ' imminent' : ''}`} aria-live="off">
        {fmtClock(ms)}
        <small>{imminent ? 'SETTLING' : 'MIN : SEC'}</small>
      </div>

      <div className={`progress${imminent ? ' imminent' : ''}`}>
        <i style={{ width: `${Math.min(100, Math.max(0, progress * 100))}%` }} />
      </div>

      <dl style={{ margin: 0 }}>
        <div className="kv">
          <dt>SETTLES AT</dt>
          <dd>{fmtTime(st.nextAirdropAt)}</dd>
        </div>
        <div className="kv">
          <dt>RECIPIENTS</dt>
          <dd>{fmtInt(st.holders)}</dd>
        </div>
        <div className="kv">
          <dt>LAST CYCLE</dt>
          <dd>{fmtSol(st.lastAirdrop.sol)} SOL</dd>
        </div>
        <div className="kv">
          <dt>PAYOUT SHARE</dt>
          <dd>{Math.round(PROTOCOL.distributionRate * 100)}% OF BUYS</dd>
        </div>
        <div className="kv">
          <dt>RESERVE ASSET</dt>
          <dd>{TOKEN.reserve}</dd>
        </div>
      </dl>
    </Panel>
  )
}
