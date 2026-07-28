/**
 * The CAT STRATEGY engine.
 *
 * One rule: the treasury only accumulates CAT. The screener runs continuously,
 * rejects everything that is not a cat, and every ten minutes the terminal
 * settles a cycle — buy CAT, distribute SOL to $CSTR holders.
 *
 * All records below are pure functions of the cycle number, so the terminal
 * shows a stable, self-consistent history without a backend. Swap these for
 * real reads in `api.ts` when the indexer is live.
 */

import { CYCLE_MS, PROTOCOL, TOKEN } from './config'
import { int, pick, range, rng, type Random } from './rng'

export type Verdict = 'ACQUIRED' | 'REJECTED' | 'WATCH'

export interface Scan {
  id: string
  cycle: number
  ts: number
  symbol: string
  name: string
  catScore: number
  liquidity: number
  marketCap: number
  holders: number
  ageHours: number
  verdict: Verdict
  reason: string
  species: string
  sig: string
}

export interface Airdrop {
  cycle: number
  ts: number
  sol: number
  recipients: number
  perHolder: number
  catAcquired: number
  sig: string
}

export interface Stats {
  cycle: number
  totalAirdrops: number
  totalSol: number
  avgPerAirdrop: number
  totalScanned: number
  rejected: number
  acquired: number
  rejectRate: number
  holders: number
  catHeld: number
  treasurySol: number
  uptimeHours: number
  lastAirdrop: Airdrop
  nextAirdropAt: number
}

/* ------------------------------------------------------------------ *
 * Cycle math
 * ------------------------------------------------------------------ */

/** Cycle index for a timestamp. Cycle 0 is genesis. */
export const cycleAt = (ts: number = Date.now()): number =>
  Math.max(0, Math.floor((ts - PROTOCOL.genesis) / CYCLE_MS))

/** Wall clock time a cycle settled. */
export const cycleTime = (cycle: number): number => PROTOCOL.genesis + cycle * CYCLE_MS

/** Milliseconds until the next settlement. */
export const msUntilNext = (ts: number = Date.now()): number =>
  cycleTime(cycleAt(ts) + 1) - ts

/* ------------------------------------------------------------------ *
 * The screener's vocabulary
 * ------------------------------------------------------------------ */

const CAT_TOKENS = [
  ['MEOWCHAIN', 'Meow Chain'],
  ['PURRSOL', 'Purr on Sol'],
  ['TABBY', 'Tabby Finance'],
  ['NYANCAT', 'Nyan Classic'],
  ['CATNIP', 'Catnip Protocol'],
  ['MAINECOON', 'Maine Coon'],
  ['SPHYNX', 'Sphynx Cash'],
  ['KITTYCOIN', 'Kitty Coin'],
  ['WHISKERS', 'Whiskers'],
  ['MRPAWS', 'Mister Paws'],
  ['CALICO', 'Calico Reserve'],
  ['BODEGA', 'Bodega Cat'],
  ['SCHRODINGR', 'Schrodinger'],
  ['LOAFCAT', 'Loaf'],
  ['MOGGY', 'Moggy Network'],
] as const

const IMPOSTORS = [
  ['SHIBWIF', 'Shib With Hat', 'CANINE'],
  ['DOGGO9000', 'Doggo 9000', 'CANINE'],
  ['PEPEMAX', 'Pepe Max', 'AMPHIBIAN'],
  ['MOONBULL', 'Moon Bull', 'BOVINE'],
  ['HAMSTR', 'Hamster Kombat', 'RODENT'],
  ['PENGU2', 'Penguin Two', 'AVIAN'],
  ['GIGACHAD', 'Gigachad Inu', 'CANINE'],
  ['FROGZ', 'Frogz', 'AMPHIBIAN'],
  ['BONKJR', 'Bonk Junior', 'CANINE'],
  ['APEX', 'Apex Ape', 'PRIMATE'],
  ['WOLFPACK', 'Wolf Pack', 'CANINE'],
  ['TURBOFISH', 'Turbo Fish', 'AQUATIC'],
  ['SNEK', 'Snek', 'REPTILE'],
  ['GOATED', 'Goated', 'CAPRINE'],
  ['LIONDAO', 'Lion DAO', 'FELINE*'],
  ['TIGERFI', 'Tiger Finance', 'FELINE*'],
  ['BEARISH', 'Bearish', 'URSINE'],
  ['MOUSEY', 'Mousey', 'RODENT'],
] as const

const REJECT_REASONS: Record<string, readonly string[]> = {
  CANINE: [
    'Canine. Out of mandate.',
    'Dog. The mandate is one word long and it is not that.',
    'Barks. Declined.',
  ],
  AMPHIBIAN: ['Amphibian. Out of mandate.', 'Wet. Not a cat.'],
  RODENT: ['Prey, not portfolio.', 'Rodent. Structurally a snack.'],
  AVIAN: ['Avian. Also prey.', 'Bird. Declined on principle.'],
  'FELINE*': [
    'Big cat. Wrong tax bracket, still not a house cat.',
    'Technically feline. Does not fit in a box. Declined.',
  ],
  DEFAULT: [
    'Not a cat. Declined.',
    'Fails the only screen that matters.',
    'Zero cat exposure. Pass.',
  ],
}

const ACQUIRE_NOTES = [
  'Verified feline. Liquidity clean, mint revoked. Accumulated.',
  'Cat confirmed on-chain. Size added to reserve.',
  'Passes the screen. Bought the whole tick.',
  'Whiskers present, authority burned. Filled.',
  'Cat, and cheap. Reserve increased.',
]

const WATCH_NOTES = [
  'Cat, but liquidity is thin. Watching.',
  'Cat confirmed. Deployer still holds size. Holding fire.',
  'Passes the screen, fails the depth test. On the list.',
]

/* ------------------------------------------------------------------ *
 * Record generation
 * ------------------------------------------------------------------ */

const sig = (r: Random, seed: string): string => {
  const alphabet = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz'
  let out = ''
  for (let i = 0; i < 44; i++) out += alphabet[Math.floor(r() * alphabet.length)]
  return seed.slice(0, 0) + out
}

/** Scans produced during a single cycle. Between three and seven. */
export function scansForCycle(cycle: number): Scan[] {
  const r = rng(`scan:${cycle}`)
  const count = int(r, 3, 7)
  const out: Scan[] = []

  for (let i = 0; i < count; i++) {
    // Roughly one in five candidates is actually a cat.
    const isCat = r() < 0.22
    let symbol: string
    let name: string
    let species: string
    let catScore: number
    let verdict: Verdict
    let reason: string

    if (isCat) {
      const [s, n] = pick(r, CAT_TOKENS)
      symbol = s
      name = n
      species = 'FELINE'
      catScore = Math.round(range(r, 82, 99))
      const thin = r() < 0.3
      verdict = thin ? 'WATCH' : 'ACQUIRED'
      reason = thin ? pick(r, WATCH_NOTES) : pick(r, ACQUIRE_NOTES)
    } else {
      const [s, n, sp] = pick(r, IMPOSTORS)
      symbol = s
      name = n
      species = sp
      catScore = sp === 'FELINE*' ? Math.round(range(r, 40, 62)) : Math.round(range(r, 0, 24))
      verdict = 'REJECTED'
      reason = pick(r, REJECT_REASONS[sp] ?? REJECT_REASONS.DEFAULT)
    }

    out.push({
      id: `${cycle}-${i}`,
      cycle,
      ts: cycleTime(cycle) + Math.floor(range(r, 0, CYCLE_MS)),
      symbol,
      name,
      species,
      catScore,
      liquidity: Math.round(range(r, 4_000, 480_000)),
      marketCap: Math.round(range(r, 30_000, 9_400_000)),
      holders: int(r, 60, 14_000),
      ageHours: Math.round(range(r, 0.2, 900) * 10) / 10,
      verdict,
      reason,
      sig: sig(r, symbol),
    })
  }

  return out.sort((a, b) => b.ts - a.ts)
}

/** The airdrop settled at the end of a cycle. */
export function airdropForCycle(cycle: number): Airdrop {
  const r = rng(`drop:${cycle}`)
  // Volume ebbs and flows across the day; a slow sine keeps it from looking random.
  const wave = 0.62 + 0.38 * Math.sin(cycle / 41) + 0.18 * Math.sin(cycle / 7.3)
  const sol = Math.round(range(r, 0.42, 2.9) * Math.max(0.25, wave) * 1000) / 1000
  const recipients = int(r, 1_180, 1_460) + Math.floor(cycle / 260)
  return {
    cycle,
    ts: cycleTime(cycle + 1),
    sol,
    recipients,
    perHolder: sol / recipients,
    catAcquired: Math.round(range(r, 120_000, 940_000) * Math.max(0.3, wave)),
    sig: sig(r, `drop${cycle}`),
  }
}

/** The most recent `n` settled airdrops, newest first. */
export function recentAirdrops(n: number, ts: number = Date.now()): Airdrop[] {
  const current = cycleAt(ts)
  const out: Airdrop[] = []
  for (let c = current - 1; c >= 0 && out.length < n; c--) out.push(airdropForCycle(c))
  return out
}

/** The most recent `n` scans across as many cycles as needed, newest first. */
export function recentScans(n: number, ts: number = Date.now()): Scan[] {
  const current = cycleAt(ts)
  const out: Scan[] = []
  for (let c = current; c >= 0 && out.length < n; c--) {
    const batch = c === current ? scansForCycle(c).filter((s) => s.ts <= ts) : scansForCycle(c)
    out.push(...batch)
  }
  return out.slice(0, n)
}

/**
 * Running totals.
 *
 * Summing every cycle since genesis would be O(n) on each tick, so the closed
 * totals are folded in coarse blocks and only the tail is summed exactly.
 */
const BLOCK = 256
const blockCache = new Map<number, { sol: number; cat: number; scans: number; rejected: number }>()

function blockTotals(block: number) {
  const cached = blockCache.get(block)
  if (cached) return cached
  let sol = 0
  let cat = 0
  let scans = 0
  let rejected = 0
  for (let c = block * BLOCK; c < (block + 1) * BLOCK; c++) {
    const drop = airdropForCycle(c)
    sol += drop.sol
    cat += drop.catAcquired
    for (const s of scansForCycle(c)) {
      scans++
      if (s.verdict === 'REJECTED') rejected++
    }
  }
  const totals = { sol, cat, scans, rejected }
  blockCache.set(block, totals)
  return totals
}

export function stats(ts: number = Date.now()): Stats {
  const current = cycleAt(ts)
  const settled = current // cycles 0..current-1 have settled
  let sol = 0
  let cat = 0
  let scans = 0
  let rejected = 0

  const fullBlocks = Math.floor(settled / BLOCK)
  for (let b = 0; b < fullBlocks; b++) {
    const t = blockTotals(b)
    sol += t.sol
    cat += t.cat
    scans += t.scans
    rejected += t.rejected
  }
  for (let c = fullBlocks * BLOCK; c < settled; c++) {
    const drop = airdropForCycle(c)
    sol += drop.sol
    cat += drop.catAcquired
    for (const s of scansForCycle(c)) {
      scans++
      if (s.verdict === 'REJECTED') rejected++
    }
  }

  // The cycle in flight contributes scans that have already printed.
  for (const s of scansForCycle(current)) {
    if (s.ts <= ts) {
      scans++
      if (s.verdict === 'REJECTED') rejected++
    }
  }

  const last = airdropForCycle(Math.max(0, settled - 1))

  return {
    cycle: current,
    totalAirdrops: settled,
    totalSol: sol,
    avgPerAirdrop: settled ? sol / settled : 0,
    totalScanned: scans,
    rejected,
    acquired: scans - rejected,
    rejectRate: scans ? rejected / scans : 0,
    holders: last.recipients,
    catHeld: cat,
    treasurySol: (sol / PROTOCOL.distributionRate) * (1 - PROTOCOL.distributionRate),
    uptimeHours: (ts - PROTOCOL.genesis) / 3_600_000,
    lastAirdrop: last,
    nextAirdropAt: cycleTime(current + 1),
  }
}

/* ------------------------------------------------------------------ *
 * Formatting helpers used across the terminal
 * ------------------------------------------------------------------ */

export const fmtSol = (n: number, dp = 3): string =>
  n.toLocaleString('en-US', { minimumFractionDigits: dp, maximumFractionDigits: dp })

export const fmtInt = (n: number): string => Math.round(n).toLocaleString('en-US')

export function fmtCompact(n: number): string {
  if (n >= 1e9) return `${(n / 1e9).toFixed(2)}B`
  if (n >= 1e6) return `${(n / 1e6).toFixed(2)}M`
  if (n >= 1e3) return `${(n / 1e3).toFixed(1)}K`
  return n.toFixed(0)
}

export const fmtUsd = (n: number): string => `$${fmtCompact(n)}`

export function fmtClock(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000))
  const m = String(Math.floor(total / 60)).padStart(2, '0')
  const s = String(total % 60).padStart(2, '0')
  return `${m}:${s}`
}

export function fmtTime(ts: number): string {
  return new Date(ts).toISOString().slice(11, 19) + 'Z'
}

export function fmtDate(ts: number): string {
  return new Date(ts).toISOString().slice(0, 16).replace('T', ' ') + 'Z'
}

export function fmtAgo(ts: number, now: number = Date.now()): string {
  const s = Math.max(0, Math.floor((now - ts) / 1000))
  if (s < 60) return `${s}s ago`
  if (s < 3600) return `${Math.floor(s / 60)}m ago`
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`
  return `${Math.floor(s / 86400)}d ago`
}

export const shortSig = (s: string): string => `${s.slice(0, 6)}…${s.slice(-6)}`

export const RESERVE = TOKEN.reserve
