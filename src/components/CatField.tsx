import { useMemo } from 'react'
import { CatSilhouette } from './Logo'
import { rng } from '../lib/rng'

/**
 * Cats, drifting across the desk behind everything else.
 *
 * Seeded so the layout is the same on every render — the cats should feel like
 * part of the room, not a new arrangement each time React blinks.
 */
export function CatField({ count = 7 }: { count?: number }) {
  const cats = useMemo(() => {
    const r = rng('catfield')
    return Array.from({ length: count }, (_, i) => {
      const size = 60 + r() * 130
      return {
        id: i,
        size,
        top: 6 + r() * 86,
        // Bigger cats amble, small ones in the distance move slower still.
        duration: 58 + r() * 90,
        delay: -r() * 120,
        flip: r() < 0.45,
        red: r() < 0.3,
        blur: size < 90 ? 1.2 : 0,
      }
    })
  }, [count])

  return (
    <div className="cat-field" aria-hidden="true">
      {cats.map((c) => (
        <div
          key={c.id}
          className={`cat-drift${c.flip ? ' flip' : ''}${c.red ? ' red' : ''}`}
          style={{
            top: `${c.top}%`,
            animationDuration: `${c.duration}s`,
            animationDelay: `${c.delay}s`,
            filter: c.blur ? `blur(${c.blur}px)` : undefined,
          }}
        >
          <CatSilhouette size={c.size} />
        </div>
      ))}
    </div>
  )
}
