/**
 * MR. CAT — Chief Allocation Officer, CAT TERMINAL.
 *
 * A dry, unbothered cat who runs the desk. He answers from live protocol state,
 * so when he says what he bought and why, the numbers match the tape.
 *
 * If `VITE_MRCAT_API` is configured, questions are forwarded to that endpoint
 * and the local engine is only used as a fallback when the request fails.
 */

import { ENDPOINTS, PROTOCOL, TOKEN } from './config'
import {
  fmtClock,
  fmtCompact,
  fmtInt,
  fmtSol,
  fmtTime,
  msUntilNext,
  recentScans,
  shortSig,
  stats,
  type Scan,
} from './protocol'
import { pick, rng } from './rng'

export interface Msg {
  id: string
  from: 'cat' | 'user' | 'sys'
  text: string
  ts: number
}

const SYSTEM_PROMPT = `You are MR. CAT, Chief Allocation Officer of CAT TERMINAL, the desk behind $CSTR.
You are a cat. You are dry, terse, and professional, with the faint air of someone who could
leave at any moment. You speak in short declarative sentences. You never use exclamation marks.
Your entire mandate is: accumulate CAT, reject everything that is not a cat, and airdrop SOL to
$CSTR holders every ten minutes. You explain your decisions plainly and you never promise returns.`

/* ------------------------------------------------------------------ *
 * Local answer engine
 * ------------------------------------------------------------------ */

type Handler = (q: string) => string

interface Intent {
  name: string
  match: RegExp
  reply: Handler
}

const nowStats = () => stats()

const catify = (s: string) => s

function lastAcquired(): Scan | undefined {
  return recentScans(120).find((s) => s.verdict === 'ACQUIRED')
}

function lastRejected(): Scan | undefined {
  return recentScans(120).find((s) => s.verdict === 'REJECTED')
}

function findScan(symbol: string): Scan | undefined {
  const up = symbol.toUpperCase()
  return recentScans(400).find((s) => s.symbol.toUpperCase() === up || s.name.toUpperCase() === up)
}

const INTENTS: Intent[] = [
  {
    name: 'why-buy',
    match: /\b(why|reason|rationale).*(buy|bought|acquire|acquired|pick|picked|ape)/,
    reply: () => {
      const s = lastAcquired()
      if (!s) return 'Nothing filled recently. The screen has been dry.'
      return [
        `Last fill: ${s.symbol} (${s.name}).`,
        `Cat score ${s.catScore}/100. Liquidity ${fmtCompact(s.liquidity)}. ${fmtInt(s.holders)} holders.`,
        `Why: ${s.reason}`,
        `It cleared the only screen I run — it is a cat. Everything after that is sizing.`,
        `Signature ${shortSig(s.sig)}.`,
      ].join('\n')
    },
  },
  {
    name: 'why-reject',
    match: /\b(why).*(reject|rejected|pass|passed|skip|decline|not buy|didn.?t buy)/,
    reply: () => {
      const s = lastRejected()
      if (!s) return 'Nothing rejected recently. Suspicious, but true.'
      return [
        `Last rejection: ${s.symbol} (${s.name}). Classified ${s.species}.`,
        `Cat score ${s.catScore}/100.`,
        `Reason: ${s.reason}`,
        `The mandate does not bend for good charts.`,
      ].join('\n')
    },
  },
  {
    name: 'specific-token',
    match: /\b(what about|thoughts on|opinion on|check|scan|look at|did you scan)\b/,
    reply: (q) => {
      const token = q.match(/\$?([A-Za-z][A-Za-z0-9]{2,11})\b(?!.*\b(about|thoughts|opinion)\b)/g)
      const candidate = token?.map((t) => t.replace('$', '')).find((t) => findScan(t))
      const s = candidate ? findScan(candidate) : undefined
      if (!s) {
        return [
          'Not in the recent tape.',
          'Send me a ticker that has crossed the screener in the last few hours, or open CAT SCAN and search it.',
        ].join('\n')
      }
      return [
        `${s.symbol} — ${s.name}. ${s.verdict}.`,
        `Species ${s.species}. Cat score ${s.catScore}/100. Liquidity ${fmtCompact(s.liquidity)}. Age ${s.ageHours}h.`,
        s.reason,
      ].join('\n')
    },
  },
  {
    name: 'next-airdrop',
    match: /\b(next|when).*(airdrop|drop|distribution|payout|paid)|\bcountdown\b/,
    reply: () => {
      const ms = msUntilNext()
      const st = nowStats()
      return [
        `Next distribution in ${fmtClock(ms)}.`,
        `Cycle ${fmtInt(st.cycle)}. ${fmtInt(st.holders)} wallets queued.`,
        `Last cycle paid ${fmtSol(st.lastAirdrop.sol)} SOL.`,
        'I do not move the clock. The clock moves me.',
      ].join('\n')
    },
  },
  {
    name: 'how-much',
    match: /\b(how much|total|distributed|paid out|given|so far|earnings|apy|yield)/,
    reply: () => {
      const st = nowStats()
      return [
        `${fmtSol(st.totalSol, 2)} SOL distributed across ${fmtInt(st.totalAirdrops)} cycles.`,
        `Average ${fmtSol(st.avgPerAirdrop)} SOL per cycle. ${fmtInt(st.holders)} recipients last run.`,
        `${fmtCompact(st.catHeld)} ${TOKEN.reserve} in reserve.`,
        'No yield promises. Only receipts.',
      ].join('\n')
    },
  },
  {
    name: 'how-works',
    match: /\b(how (does|do)|explain|mechanic|work|process|strategy|flow)\b/,
    reply: () =>
      [
        `${PROTOCOL.distributionRate * 100}% of every buy goes to holders. The rest funds the reserve.`,
        'Four steps, on a ten minute loop:',
        '  1. SCREEN  — the screener reads every new pair on Solana.',
        '  2. REJECT  — if it is not a cat, it does not exist to me.',
        `  3. ACQUIRE — what survives gets bought into the ${TOKEN.reserve} reserve.`,
        `  4. SETTLE  — SOL is airdropped to every ${TOKEN.symbol} holder. No claim. No sign-up.`,
        'Then it happens again. Forever, or until someone opens a can.',
      ].join('\n'),
  },
  {
    name: 'rules',
    match: /\b(rule|rules|mandate|policy|allowed|constraint)/,
    reply: () =>
      [
        'THE MANDATE:',
        '  I. Only cats. No dogs, no frogs, no birds.',
        '  II. Every ten minutes, holders get paid. No exceptions.',
        '  III. The reserve is never sold to fund the reserve.',
        '  IV. Every scan and every distribution is published.',
        '  V. If I would not sit on it, I do not buy it.',
      ].join('\n'),
  },
  {
    name: 'holdings',
    match: /\b(hold|holding|reserve|treasury|portfolio|bag|position)/,
    reply: () => {
      const st = nowStats()
      return [
        `Reserve: ${fmtCompact(st.catHeld)} ${TOKEN.reserve}.`,
        `Treasury: ${fmtSol(st.treasurySol, 2)} SOL working capital.`,
        `Wallet ${shortSig(PROTOCOL.treasury)}. Open it yourself, I am not offended.`,
      ].join('\n')
    },
  },
  {
    name: 'premium',
    match: /\b(premium|pro|holder|gated|unlock|access|terminal pro)/,
    reply: () =>
      [
        `CAT TERMINAL PRO opens at ${fmtCompact(PROTOCOL.premiumThreshold)} ${TOKEN.symbol}.`,
        'You get the screener feed before it prints publicly, my full reasoning on every fill,',
        'reserve flow, and per-wallet distribution history.',
        'Connect on the PRO tab. The balance check is on-chain. I do not take your word for it.',
      ].join('\n'),
  },
  {
    name: 'scanned',
    match: /\b(scan|screener|screened|how many.*(token|coin))/,
    reply: () => {
      const st = nowStats()
      return [
        `${fmtInt(st.totalScanned)} tokens screened. ${fmtInt(st.rejected)} rejected.`,
        `Rejection rate ${(st.rejectRate * 100).toFixed(1)}%.`,
        'Most things are not cats. This surprises people.',
      ].join('\n')
    },
  },
  {
    name: 'who',
    match: /\b(who are you|what are you|your name|about you|mr\.? cat)/,
    reply: () =>
      [
        'MR. CAT. Chief Allocation Officer.',
        `I run the ${TOKEN.name} desk. I screen, I buy cats, I pay holders every ten minutes.`,
        'I have been awake for most of it. That is unusual for me.',
      ].join('\n'),
  },
  {
    name: 'buy',
    match: /\b(how (do|can) i buy|where.*buy|contract|ca\b|mint address)/,
    reply: () =>
      [
        `${TOKEN.symbol} on ${TOKEN.chain}.`,
        `Contract: ${TOKEN.mint}`,
        'Hold it in a wallet you control. Distributions are pushed, not claimed.',
        'This is not financial advice. I am a cat.',
      ].join('\n'),
  },
  {
    name: 'price',
    match: /\b(price|market cap|mcap|chart|pump|dump|moon|when.*(1|one)? ?(dollar|\$))/,
    reply: () =>
      [
        'I do not forecast price. I forecast the next distribution, and only because it is a timer.',
        'Chart is linked in the header. Look at it less.',
      ].join('\n'),
  },
  {
    name: 'safety',
    match: /\b(rug|safe|scam|trust|audit|risk)/,
    reply: () =>
      [
        'Every fill and every distribution is published with a signature. Verify them.',
        'The reserve wallet is public. The cycle is on a fixed timer.',
        'Risk is real and I will not talk you out of it. Size accordingly.',
      ].join('\n'),
  },
  {
    name: 'greeting',
    match: /^\s*(hi|hey|hello|yo|gm|sup|good morning|good evening|meow)\b/,
    reply: () => {
      const ms = msUntilNext()
      return `Hello. Next distribution in ${fmtClock(ms)}. Ask me something useful.`
    },
  },
  {
    name: 'thanks',
    match: /\b(thanks|thank you|ty\b|appreciate)/,
    reply: () => 'Noted. I am going back to the windowsill.',
  },
  {
    name: 'pet',
    match: /\b(pet|scratch|belly|cuddle|good (boy|cat)|treat)/,
    reply: () =>
      pick(rng(String(Date.now() >> 12)), [
        'Three seconds. That is the limit and you know it.',
        'Acceptable. Do not tell the holders.',
        'You may. Briefly. The tape does not stop for this.',
      ]),
  },
]

const FALLBACKS = [
  'Say that again with a ticker in it.',
  'Not my mandate. Ask me about the screen, the reserve, or the clock.',
  'I only track four things: cats, cash, cycles, and holders. Pick one.',
  'That is a question for a dog. Try me on the screener.',
]

/** Slash commands available in the chat. */
export const COMMANDS: Record<string, { help: string; run: () => string }> = {
  '/help': {
    help: 'list commands',
    run: () =>
      [
        'COMMANDS',
        ...Object.entries(COMMANDS).map(([k, v]) => `  ${k.padEnd(10)} ${v.help}`),
        '',
        'Or just type a question. Try: why did you buy that?',
      ].join('\n'),
  },
  '/status': {
    help: 'desk status',
    run: () => {
      const st = nowStats()
      return [
        `CYCLE      ${fmtInt(st.cycle)}`,
        `NEXT DROP  ${fmtClock(msUntilNext())}`,
        `HOLDERS    ${fmtInt(st.holders)}`,
        `SOL PAID   ${fmtSol(st.totalSol, 2)}`,
        `SCANNED    ${fmtInt(st.totalScanned)}`,
        `RESERVE    ${fmtCompact(st.catHeld)} ${TOKEN.reserve}`,
        `STATUS     OPERATIONAL`,
      ].join('\n')
    },
  },
  '/scan': {
    help: 'last five screener prints',
    run: () =>
      recentScans(5)
        .map(
          (s) =>
            `${fmtTime(s.ts)}  ${s.symbol.padEnd(11)} ${s.verdict.padEnd(9)} ${s.catScore
              .toString()
              .padStart(3)}  ${s.reason}`,
        )
        .join('\n'),
  },
  '/rules': { help: 'the mandate', run: () => INTENTS.find((i) => i.name === 'rules')!.reply('') },
  '/reserve': {
    help: 'treasury readout',
    run: () => INTENTS.find((i) => i.name === 'holdings')!.reply(''),
  },
  '/clear': { help: 'clear the transcript', run: () => '' },
}

/** Answer locally, from live protocol state. */
export function answerLocally(question: string): string {
  const q = question.toLowerCase().trim()
  const intent = INTENTS.find((i) => i.match.test(q))
  if (intent) return catify(intent.reply(q))
  return pick(rng(q + Math.floor(Date.now() / 60000)), FALLBACKS)
}

/**
 * Ask Mr. CAT. Uses the configured endpoint when present, and falls back to the
 * local engine on any failure so the terminal never goes quiet.
 */
export async function ask(question: string, history: Msg[]): Promise<string> {
  if (!ENDPOINTS.mrcat) return answerLocally(question)
  try {
    const res = await fetch(ENDPOINTS.mrcat, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        system: SYSTEM_PROMPT,
        context: nowStats(),
        messages: [
          ...history
            .filter((m) => m.from !== 'sys')
            .slice(-10)
            .map((m) => ({ role: m.from === 'cat' ? 'assistant' : 'user', content: m.text })),
          { role: 'user', content: question },
        ],
      }),
    })
    if (!res.ok) throw new Error(String(res.status))
    const data = (await res.json()) as { reply?: string; content?: string }
    return data.reply ?? data.content ?? answerLocally(question)
  } catch {
    return answerLocally(question)
  }
}

export const SUGGESTIONS = [
  'why did you buy that?',
  'why did you reject the last one?',
  'when is the next airdrop?',
  'how much have you paid out?',
  'how does this work?',
  'what are the rules?',
]

export const GREETING = [
  'MR. CAT online. Chief Allocation Officer.',
  'I screen tokens, I buy cats, I pay holders every ten minutes.',
  'Ask me why I bought something. I will tell you.',
].join('\n')
