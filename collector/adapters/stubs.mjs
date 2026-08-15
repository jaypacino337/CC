/**
 * Adapters that still need an endpoint.
 *
 * Each throws a clear, specific error which the runner records and the desk
 * displays on the venue's card. That is deliberate: an empty column labelled
 * "needs endpoint" is useful, and a column of invented numbers is worse than no
 * column at all.
 *
 * To finish one: find the venue's funding endpoint, implement `fetchQuotes` to
 * return `{ venueId, market, ratePerInterval, intervalHours, observedAt }`, and
 * confirm the interval against the venue's own docs before you set it.
 */

import { NeedsEndpointError } from '../lib/http.mjs'

const stub = (id, intervalHours, what, hint) => ({
  id,
  intervalHours,
  ENDPOINT_STATUS: { markets: 'missing' },
  hint,
  async fetchQuotes() {
    throw new NeedsEndpointError(id, what)
  },
})

export const perpl = stub(
  'perpl',
  1,
  'funding endpoint not mapped',
  'Start at github.com/PerplFoundation/api-docs — /v1/pub/context returns markets and tokens, ' +
    'which is likely the entry point. Interval is reported hourly; confirm before trusting it.',
)

export const phoenix = stub(
  'phoenix',
  1,
  'funding endpoint not mapped',
  'docs.phoenix.trade. Everything settles on-chain, so a Solana RPC read is a viable fallback ' +
    'if the REST surface is thin. loris.tools already publishes Phoenix funding — reconcile ' +
    'against that rather than trusting this adapter alone on day one.',
)

export const ondo = stub(
  'ondo',
  null,
  'funding endpoint and interval both unknown',
  'The interval is genuinely unconfirmed — do not default it to 1h or 8h. Read the order ' +
    'ticket or product terms first. Equity perps also have session boundaries that crypto ' +
    'pairs do not; the collector should record whether the underlying was open.',
)

export const arcus = stub(
  'arcus',
  1,
  'funding endpoint not mapped',
  'arcus.xyz, Robinhood Chain (Arbitrum L2). Maker rebates settle in epochs, so realised fees ' +
    'are not knowable at fill time — record the epoch alongside each quote.',
)

export const STUBS = [perpl, phoenix, ondo, arcus]
