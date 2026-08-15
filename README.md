# Funding Desk — tokenless perp DEXs

A funding-rate arbitrage terminal for the six perp DEXs that **have no token yet**:
Variational, Perpl, Pacifica, Phoenix, Ondo Perps and Arcus.

[loris.tools](https://loris.tools) already scans funding across 25+ established
venues with heatmaps, history and a delta-neutral trade workflow. This desk does
not duplicate that. It covers the pre-token venues, where the objective inverts:
funding is not the trade, it is the **cost of carrying the position that farms
the airdrop**. The question stops being "what does this pay" and becomes "what
does a point cost me" — and the target is a cost per point that is *negative*.

```
DESK       normalised funding matrix, settlement clocks, ranked pairs
VENUES     every parameter with a source and a confidence badge
CALC       net edge, breakeven hold, liquidation distance, cost per point
GUIDE      the full playbook, mechanics through automation
AUTOMATE   collector pipeline, scheduling, finishing a stub adapter
```

## Running it

```bash
npm install
npm run dev        # http://localhost:5173
npm run collect    # pull funding → public/data/funding.json
npm run build
npm run typecheck
```

`dist/` is fully static. The only hosting requirement is that unknown paths fall
back to `index.html`, since routing is client-side.

## The data rule

**The front end never generates a funding number.** Every rate comes from a
snapshot written by `collector/`. If the collector has not run, the desk shows
NO DATA and the matrix stays empty — it does not fall back to a plausible
figure. People size positions off screens like this one.

The same rule governs venue parameters. Everything in `src/lib/venues.ts` is a
`Fact`, not a bare number, and carries a source and a confidence level that the
UI renders next to the value:

| Badge | Meaning |
| --- | --- |
| `VERIFIED` | Read in the venue's own documentation, linked |
| `REPORTED` | Credible third party; the venue has not confirmed it |
| `UNVERIFIED` | Nobody has confirmed it — treat as a guess |
| `CONFLICTING` | Sources disagree; the note explains how |

Unknown values stay `null` and render as "unknown". Currently **33 of 72
parameters** across the six venues are pinned down, and the desk says so in its
own hero rather than burying it.

Sample data exists for layout review at `?sample=1`, wears a red banner for the
whole session, and cannot be mistaken for live.

### The Variational interval

Worth calling out because it changes every number computed against that venue.
Their docs describe the funding window as *inherited* — Bybit's if the market
trades there, else Binance's, else 1h. Widely-repeated third-party coverage
instead states a flat 4h. Those imply APRs differing by up to **8×**.

The desk refuses to pick. Variational shows `CONFLICTING`, is excluded from pair
ranking, and its adapter emits `intervalHours: null`. Confirming it against a
live order ticket is a five-minute job and the single highest-value thing anyone
can do to this repo.

## Collector

Six adapters. **Two are wired, four are stubs**, and none has been executed
against a live endpoint — the environment this was built in had no network
egress to the venue domains.

| Venue | Interval | Status |
| --- | --- | --- |
| Pacifica | 1h `VERIFIED` | History endpoint from docs; market-list path inferred |
| Variational | **unknown** | Base URL reported, path inferred |
| Perpl | 1h `REPORTED` | Stub — start at `github.com/PerplFoundation/api-docs` |
| Phoenix | 1h `REPORTED` | Stub — `docs.phoenix.trade`, or read Solana directly |
| Ondo | **unknown** | Stub — interval genuinely unconfirmed |
| Arcus | 1h `REPORTED` | Stub — record the rebate epoch with each quote |

A stub throws a named error, the runner records it, and the desk prints it on
that venue's card. An empty column labelled "needs endpoint" is honest; a column
of invented numbers is not.

See [`collector/README.md`](collector/README.md) for adapter contracts,
scheduling and backfill.

## Layout

| Path | Contents |
| --- | --- |
| `src/lib/venues.ts` | Venue registry — the spine. Start here. |
| `src/lib/funding.ts` | Normalisation, pair edge, breakeven, risk, points economics |
| `src/lib/data.ts` | Snapshot loading and the NO DATA / stale states |
| `collector/` | Adapters and the runner |
| `src/pages/Guide.tsx` | The playbook |

Rates are stored per settlement interval, exactly as each venue publishes them,
and normalised to hourly in exactly one place. Adapters that helpfully
pre-annualise are the most common source of an eight-fold error, and it is
silent — everything still renders, it is just all wrong.

## Sources

Compiled 15 Aug 2026 from public documentation and third-party coverage:
Variational, Pacifica and Phoenix docs; the Perpl API repository;
[loris.tools](https://loris.tools) exchange pages; and published venue reviews.
Framing on cost-per-point owes a lot to [@0xTimberJ](https://x.com/0xTimberJ).

**None of it was confirmed against a live account.** Funding rates, fee
schedules and points formulas change without notice. Verify before you size.

## Disclaimer

Not financial advice. Delta-neutral is not risk-free — one-sided liquidation,
ADL, oracle divergence, venue downtime and points-rule changes are all live
risks, covered in the guide's risk register. Points programmes are under no
obligation to pay anything at all.
