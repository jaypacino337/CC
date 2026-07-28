import { TOKEN } from '../lib/config'
import { fmtCompact, fmtInt, fmtSol } from '../lib/protocol'
import { useStats } from '../lib/useProtocol'

type Accent = '' | 'red' | 'green' | 'amber'

function Tile({
  label,
  value,
  unit,
  note,
  accent = '',
}: {
  label: string
  value: string
  unit?: string
  note?: string
  accent?: Accent
}) {
  return (
    <div className={`tile ${accent}`}>
      <div className="label">{label}</div>
      <div className="val">
        {value}
        {unit && <small>{unit}</small>}
      </div>
      {note && <div className="note">{note}</div>}
    </div>
  )
}

export function StatTiles() {
  const st = useStats()

  return (
    <div className="stats">
      <Tile
        label="Total airdrops"
        value={fmtInt(st.totalAirdrops)}
        note="settled cycles since genesis"
      />
      <Tile
        label="Total distributed"
        value={fmtSol(st.totalSol, 2)}
        unit="SOL"
        note={`to ${fmtInt(st.holders)} holders`}
        accent="green"
      />
      <Tile
        label="Average per cycle"
        value={fmtSol(st.avgPerAirdrop)}
        unit="SOL"
        note="rolling mean, all cycles"
        accent="amber"
      />
      <Tile
        label="Tokens screened"
        value={fmtInt(st.totalScanned)}
        note={`${(st.rejectRate * 100).toFixed(1)}% rejected — not cats`}
        accent="red"
      />
    </div>
  )
}

export function ReserveTiles() {
  const st = useStats()
  return (
    <div className="stats">
      <Tile
        label={`${TOKEN.reserve} in reserve`}
        value={fmtCompact(st.catHeld)}
        note="never sold, only added to"
      />
      <Tile
        label="Treasury"
        value={fmtSol(st.treasurySol, 2)}
        unit="SOL"
        note="working capital"
        accent="green"
      />
      <Tile
        label="Accepted"
        value={fmtInt(st.acquired)}
        note="candidates that were cats"
        accent="amber"
      />
      <Tile
        label="Rejected"
        value={fmtInt(st.rejected)}
        note="dogs, frogs, birds, other"
        accent="red"
      />
    </div>
  )
}
