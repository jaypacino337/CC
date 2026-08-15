# Collector

Pulls funding rates from each venue and writes a single snapshot the front end
reads. The browser never calls a venue API directly — that would mean CORS, rate
limits shared across every visitor, and keys in client code.

```bash
node collector/index.mjs                    # → public/data/funding.json
node collector/index.mjs --out /tmp/x.json
```

## Status of each adapter

Written from public API references. **None has been executed against a live
endpoint** — the environment this was built in had no egress to the venue
domains, so treat every path below as needing one verification run.

| Venue | Interval | Endpoint | Status |
| --- | --- | --- | --- |
| Pacifica | 1h | `GET /api/v1/funding_rate/history` | History path from docs; market-list path inferred |
| Variational | **unknown** | `/api/v1/market/stats` | Base URL reported, path inferred |
| Perpl | 1h (reported) | — | Stub. Start at `github.com/PerplFoundation/api-docs` |
| Phoenix | 1h (reported) | — | Stub. `docs.phoenix.trade`, or read Solana directly |
| Ondo | **unknown** | — | Stub. Interval genuinely unconfirmed |
| Arcus | 1h (reported) | — | Stub. Record the rebate epoch with each quote |

A stub throws a named error; the runner records it and the desk prints it on
that venue's card. That is the intended behaviour — a column marked "needs
endpoint" is honest, a column of invented numbers is not.

## Variational's interval

`intervalHours` is `null` on purpose. Their docs describe the window as
inherited — Bybit's if the market trades there, else Binance's, else 1h —
while secondary coverage states a flat 4h. Those imply APRs that differ by up
to 8x. Until someone confirms it against a live order ticket, the desk excludes
Variational from pair ranking instead of guessing. Resolve it and the venue
lights up everywhere at once.

## Writing a new adapter

Export three things:

```js
export const id = 'venue'
export const intervalHours = 1        // null if genuinely unknown — never guess
export async function fetchQuotes() {
  return [{
    venueId: id,
    market: 'BTC',
    ratePerInterval: 0.0000125,       // decimal per interval, NOT annualised
    intervalHours,
    observedAt: Date.now(),
    openInterestUsd: null,
  }]
}
```

`ratePerInterval` is the venue's own published number, unmodified. Normalisation
happens once, in `src/lib/funding.ts`. Adapters that pre-annualise are the most
common source of an eight-fold error.

## Scheduling

Any of these work, in rough order of effort:

```
*/5 * * * *  cd /srv/desk && node collector/index.mjs   # cron
```

- **GitHub Action** on a `schedule:` trigger that commits the JSON. Free, and
  the commit history becomes your backfill.
- **Serverless cron** (Vercel/Cloudflare) writing to object storage, with the
  front end reading that URL instead of `/data/`.

Five minutes is a sensible floor. Hourly-settling venues do not reprice fast
enough to need more, and Variational's limit is 10 requests per 10 seconds.

## Backfill

Pacifica's history endpoint pages 4000 rows at a time — about 166 days at 1h
intervals. `fetchHistory(symbol, limit)` in `adapters/pacifica.mjs` returns
`{ ts, rate }[]` ready to write to disk. The other venues need their history
paths mapped first; where none exists, the only way to build history is to keep
your own snapshots, which is a good reason to start running the collector before
you need the data.
