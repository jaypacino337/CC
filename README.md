# CAT TERMINAL — $CSTR

A terminal for a treasury desk with one instruction.

CAT TERMINAL screens every new pair on Solana, rejects anything that is not a
cat, buys CAT with what is left, and airdrops SOL to every $CSTR holder on a ten
minute cycle. Mr. CAT — the desk's chief allocation officer — will tell you why
he bought something if you ask him.

```
TERMINAL   the desk: countdown, live stats, Mr. CAT, and the full explainer
CAT SCAN   every screener verdict and every settled airdrop, on the record
PRO        holder-only desk, unlocked at 250K $CSTR
```

## Running it

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # static bundle in dist/
npm run preview    # serve the built bundle
npm run typecheck
```

The output in `dist/` is fully static — drop it on Vercel, Netlify, Cloudflare
Pages, or any bucket. The only server-side requirement is that unknown paths
fall back to `index.html`, since routing is client-side.

## How it is wired

| Path | What lives there |
| --- | --- |
| `src/lib/config.ts` | Ticker, mint, cycle length, payout share, PRO threshold, links. Start here. |
| `src/lib/protocol.ts` | The cycle engine — scans, airdrops, running totals, formatters. |
| `src/lib/mrcat.ts` | Mr. CAT's persona, intents, and slash commands. |
| `src/lib/holder.ts` | PRO balance verification. |
| `src/components/` | Panels, tables, countdown, chat, drifting cats. |
| `src/pages/` | `Terminal`, `CatScan`, `Pro`. |
| `src/styles/app.css` | The whole design system, one file, tokens at the top. |

### The data is simulated until you point it at something real

Every number on the terminal is derived deterministically from the cycle number,
so history is stable across reloads and devices — a refresh never rewrites the
past, it only reveals the next cycle. This exists so the interface is complete
and reviewable before the indexer is. `protocol.ts` is the single seam: replace
`scansForCycle`, `airdropForCycle` and `stats` with reads from your backend and
every screen follows, because nothing else generates data.

### Environment variables

All optional. Without them the terminal runs on simulation and says so wherever
it matters.

```bash
VITE_CSTR_MINT=...        # contract address, shown in the UI and used for balance lookups
VITE_GENESIS=2026-06-01T00:00:00.000Z   # cycle 0 — history is counted from here
VITE_RPC_URL=...          # Solana RPC; enables real on-chain PRO verification
VITE_MRCAT_API=...        # chat endpoint; when set, Mr. CAT answers from your model
```

**`VITE_MRCAT_API`** receives `POST { system, context, messages }` and should
return `{ reply: string }`. Any failure falls back to the local engine, so the
chat never goes silent. `system` carries Mr. CAT's persona and `context` carries
current protocol stats — pass both through to the model so his numbers match the
tape.

**`VITE_RPC_URL`** switches PRO from the demo gate to a real
`getTokenAccountsByOwner` lookup. The check is read-only: no wallet connection,
no signing, no approvals. Keep it that way.

## Branding

`public/brand/` holds placeholder artwork with swap instructions in its own
README. The header mark is drawn inline in `src/components/Logo.tsx` so it
inherits the palette.

```
bg      #06070A      blue  #3B82F6      red    #FF4D4D
panel   #0A0C12      cyan  #22D3EE      green  #35D6A0      amber #F2B83C
```

## A note on claims

$CSTR is a memecoin. Distributions depend entirely on trading activity and are
never guaranteed. The interface is deliberately built so that every figure it
shows can be checked against a signature, and the disclaimer in the status bar
should stay there.
