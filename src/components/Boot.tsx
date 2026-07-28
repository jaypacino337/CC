import { useEffect, useState } from 'react'
import { PROTOCOL, TOKEN } from '../lib/config'

const LINES = [
  `${TOKEN.product} v0.1 — ${TOKEN.chain}`,
  'mounting screener .................. ok',
  'loading mandate ................... ok',
  `reserve asset ..................... ${TOKEN.reserve}`,
  `cycle length ...................... ${PROTOCOL.cycleMinutes}m`,
  'waking MR. CAT .................... ok',
  '',
  'desk operational.',
]

/** Cold-start sequence. Shown once per browser session. */
export function Boot() {
  const [shown, setShown] = useState(() => {
    try {
      return sessionStorage.getItem('cstr.booted') !== '1'
    } catch {
      return true
    }
  })
  const [n, setN] = useState(0)

  useEffect(() => {
    if (!shown) return
    if (n >= LINES.length) {
      const t = window.setTimeout(() => {
        try {
          sessionStorage.setItem('cstr.booted', '1')
        } catch {
          /* ignore */
        }
        setShown(false)
      }, 420)
      return () => window.clearTimeout(t)
    }
    const t = window.setTimeout(() => setN((v) => v + 1), n === 0 ? 90 : 130)
    return () => window.clearTimeout(t)
  }, [n, shown])

  if (!shown) return null

  const done = n >= LINES.length

  return (
    <div className={`boot${done ? ' done' : ''}`} role="status" aria-live="polite">
      <pre>
        {LINES.slice(0, n).map((line, i) => (
          <span key={i}>
            {line.includes(' ok') ? (
              <>
                {line.replace(' ok', ' ')}
                <b>ok</b>
              </>
            ) : i === 0 ? (
              <u>{line}</u>
            ) : (
              line
            )}
            {'\n'}
          </span>
        ))}
        {!done && <span className="caret" />}
      </pre>
    </div>
  )
}
