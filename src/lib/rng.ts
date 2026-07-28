/**
 * Tiny deterministic RNG.
 *
 * Every record the terminal shows is derived from its cycle number, so the
 * history is identical on every device and every reload — a refresh never
 * rewrites the past, it only reveals the next cycle.
 */

/** FNV-1a — string to 32 bit seed. */
export function hash(input: string): number {
  let h = 0x811c9dc5
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i)
    h = Math.imul(h, 0x01000193)
  }
  return h >>> 0
}

/** mulberry32 — small, fast, good enough for cosmetic data. */
export function rng(seed: number | string) {
  let a = typeof seed === 'string' ? hash(seed) : seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export type Random = () => number

export const pick = <T,>(r: Random, list: readonly T[]): T =>
  list[Math.floor(r() * list.length) % list.length]

export const range = (r: Random, min: number, max: number): number => min + r() * (max - min)

export const int = (r: Random, min: number, max: number): number =>
  Math.floor(range(r, min, max + 1))
