import { useEffect, useMemo, useState } from 'react'
import { msUntilNext, recentAirdrops, recentScans, stats, type Stats } from './protocol'

/** A clock that ticks every `everyMs`. One shared source of "now". */
export function useNow(everyMs = 1000): number {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), everyMs)
    return () => window.clearInterval(id)
  }, [everyMs])
  return now
}

/** Live protocol stats, recomputed once a second. */
export function useStats(): Stats {
  const now = useNow(1000)
  // Bucket to the second so the memo does not thrash on sub-second renders.
  return useMemo(() => stats(now), [Math.floor(now / 1000)]) // eslint-disable-line react-hooks/exhaustive-deps
}

/** Milliseconds remaining until the next settlement. */
export function useCountdown(): { ms: number; progress: number } {
  const now = useNow(1000)
  const ms = msUntilNext(now)
  return { ms, progress: 1 - ms / (10 * 60_000) }
}

export function useScans(n: number) {
  const now = useNow(5000)
  return useMemo(() => recentScans(n, now), [n, Math.floor(now / 5000)]) // eslint-disable-line react-hooks/exhaustive-deps
}

export function useAirdrops(n: number) {
  const now = useNow(5000)
  return useMemo(() => recentAirdrops(n, now), [n, Math.floor(now / 5000)]) // eslint-disable-line react-hooks/exhaustive-deps
}

/** Reveals children once they scroll into view — used for the section fades. */
export function useReveal<T extends HTMLElement>() {
  const [el, setEl] = useState<T | null>(null)
  const [shown, setShown] = useState(false)
  useEffect(() => {
    if (!el || shown) return
    if (!('IntersectionObserver' in window)) {
      setShown(true)
      return
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setShown(true)
          io.disconnect()
        }
      },
      { rootMargin: '0px 0px -12% 0px' },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [el, shown])
  return { ref: setEl, shown }
}
