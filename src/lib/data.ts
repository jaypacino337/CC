/**
 * Snapshot loading.
 *
 * The desk reads a static JSON snapshot written by `collector/`. It never
 * generates a funding number of its own. If the collector has not run, or its
 * output is stale, the UI says so in as many words rather than showing a
 * plausible figure — someone is going to size a position off this screen.
 *
 * Sample data exists for local development and is only loaded when the URL
 * carries `?sample=1`. When it is on, the desk wears a red banner for the whole
 * session. There is deliberately no way to make sample data look live.
 */

import { useEffect, useState } from 'react'
import type { FundingQuote } from './funding'

export interface Snapshot {
  /** When the collector finished this run. Null means it has never run. */
  generatedAt: number | null
  /** Per-venue collection result, including failures. */
  venues: VenueResult[]
  quotes: FundingQuote[]
  /** Set by the sample fixture. The real collector must never write this. */
  sample?: boolean
}

export interface VenueResult {
  venueId: string
  ok: boolean
  /** Populated when ok is false. Shown verbatim in the UI. */
  error?: string
  marketCount: number
  fetchedAt: number | null
}

export type LoadState =
  | { status: 'loading' }
  | { status: 'no-data'; reason: string }
  | { status: 'ok'; snapshot: Snapshot; ageMs: number; stale: boolean }

/** Snapshots older than this are called out as stale. */
export const STALE_AFTER_MS = 15 * 60_000

const EMPTY: Snapshot = { generatedAt: null, venues: [], quotes: [] }

export const isSampleMode = (): boolean =>
  typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('sample')

export async function loadSnapshot(): Promise<Snapshot> {
  const path = isSampleMode() ? '/data/funding.sample.json' : '/data/funding.json'
  const res = await fetch(path, { cache: 'no-store' })
  if (!res.ok) throw new Error(`${path} → HTTP ${res.status}`)
  const json = (await res.json()) as Snapshot
  if (typeof json !== 'object' || json === null) throw new Error('snapshot is not an object')
  return { ...EMPTY, ...json }
}

/** Polls the snapshot. The collector writes on its own cadence; this just re-reads. */
export function useSnapshot(pollMs = 30_000): LoadState {
  const [state, setState] = useState<LoadState>({ status: 'loading' })

  useEffect(() => {
    let alive = true

    const read = async () => {
      try {
        const snapshot = await loadSnapshot()
        if (!alive) return
        if (snapshot.generatedAt === null || snapshot.quotes.length === 0) {
          setState({
            status: 'no-data',
            reason:
              snapshot.generatedAt === null
                ? 'The collector has not run yet.'
                : 'The collector ran but returned no quotes.',
          })
          return
        }
        const ageMs = Date.now() - snapshot.generatedAt
        setState({ status: 'ok', snapshot, ageMs, stale: ageMs > STALE_AFTER_MS })
      } catch (err) {
        if (!alive) return
        setState({
          status: 'no-data',
          reason: err instanceof Error ? err.message : 'Snapshot could not be read.',
        })
      }
    }

    void read()
    const id = window.setInterval(read, pollMs)
    return () => {
      alive = false
      window.clearInterval(id)
    }
  }, [pollMs])

  return state
}

/** A ticking clock, for countdowns. */
export function useNow(everyMs = 1000): number {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), everyMs)
    return () => window.clearInterval(id)
  }, [everyMs])
  return now
}

/** Distinct markets present in a snapshot, most-covered first. */
export function marketsIn(quotes: FundingQuote[]): string[] {
  const counts = new Map<string, number>()
  for (const q of quotes) counts.set(q.market, (counts.get(q.market) ?? 0) + 1)
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([m]) => m)
}

export const quotesForMarket = (quotes: FundingQuote[], market: string): FundingQuote[] =>
  quotes.filter((q) => q.market === market)
