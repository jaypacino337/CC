/**
 * Holder verification for CAT TERMINAL PRO.
 *
 * When a Solana RPC is configured the balance is read on-chain. Without one the
 * terminal runs a deterministic demo gate so the PRO surface can be designed and
 * reviewed before the token exists — the demo path is always labelled as such in
 * the UI, it never claims to have verified anything.
 */

import { ENDPOINTS, PROTOCOL, TOKEN } from './config'
import { hash } from './rng'

export interface HolderState {
  address: string
  balance: number
  verified: boolean
  /** True when the balance came from an RPC rather than the demo gate. */
  onChain: boolean
  checkedAt: number
}

const STORAGE_KEY = 'cstr.holder.v1'
const BASE58 = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/

export const isAddress = (s: string): boolean => BASE58.test(s.trim())

async function fetchOnChainBalance(address: string): Promise<number> {
  const res = await fetch(ENDPOINTS.rpc, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      jsonrpc: '2.0',
      id: 1,
      method: 'getTokenAccountsByOwner',
      params: [address, { mint: TOKEN.mint }, { encoding: 'jsonParsed' }],
    }),
  })
  if (!res.ok) throw new Error(`rpc ${res.status}`)
  const data = await res.json()
  if (data.error) throw new Error(data.error.message ?? 'rpc error')
  const accounts: unknown[] = data.result?.value ?? []
  return accounts.reduce<number>((sum, acc) => {
    const amount = (acc as Record<string, any>)?.account?.data?.parsed?.info?.tokenAmount
      ?.uiAmount
    return sum + (typeof amount === 'number' ? amount : 0)
  }, 0)
}

/** Deterministic stand-in balance, so the same address always sees the same result. */
function demoBalance(address: string): number {
  const h = hash(address)
  // Roughly two thirds of addresses clear the threshold, so the gate is
  // demonstrable in both directions.
  const scale = (h % 1000) / 1000
  return Math.round(scale * PROTOCOL.premiumThreshold * 2.6)
}

export async function verifyHolder(addressInput: string): Promise<HolderState> {
  const address = addressInput.trim()
  if (!isAddress(address)) throw new Error('Not a valid Solana address.')

  let balance: number
  let onChain = false

  if (ENDPOINTS.rpc) {
    balance = await fetchOnChainBalance(address)
    onChain = true
  } else {
    // Small delay so the terminal reads as though it queried something.
    await new Promise((r) => setTimeout(r, 420))
    balance = demoBalance(address)
  }

  const state: HolderState = {
    address,
    balance,
    onChain,
    verified: balance >= PROTOCOL.premiumThreshold,
    checkedAt: Date.now(),
  }
  save(state)
  return state
}

export function load(): HolderState | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as HolderState
    // Re-verify after an hour; balances move.
    if (Date.now() - parsed.checkedAt > 3_600_000) return null
    return parsed
  } catch {
    return null
  }
}

function save(state: HolderState) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
  } catch {
    /* private mode — the gate simply will not persist */
  }
}

export function clear() {
  try {
    localStorage.removeItem(STORAGE_KEY)
  } catch {
    /* ignore */
  }
}

/** True when no RPC is configured and the gate is running on demo data. */
export const isDemoGate = !ENDPOINTS.rpc
