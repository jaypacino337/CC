#!/usr/bin/env node
/**
 * Collector runner.
 *
 * Runs every adapter, writes one snapshot to public/data/funding.json, and
 * records failures rather than hiding them. A venue that errored appears in the
 * snapshot with its error string so the desk can show exactly what is missing.
 *
 *   node collector/index.mjs
 *   node collector/index.mjs --out some/other/path.json
 *
 * Run it on a schedule — cron, a GitHub Action, or a serverless timer — and
 * commit or upload the output. The front end is static and only ever reads this
 * file, which keeps the venue APIs off the browser's CORS path entirely.
 *
 * Exit codes: 0 if at least one adapter produced quotes, 1 if all failed.
 */

import { writeFile, mkdir } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import * as pacifica from './adapters/pacifica.mjs'
import * as variational from './adapters/variational.mjs'
import { STUBS } from './adapters/stubs.mjs'

const ADAPTERS = [pacifica, variational, ...STUBS]

const argOut = process.argv.indexOf('--out')
const OUT = resolve(argOut > -1 ? process.argv[argOut + 1] : 'public/data/funding.json')

async function run() {
  const started = Date.now()
  const venues = []
  const quotes = []

  const results = await Promise.allSettled(
    ADAPTERS.map(async (a) => ({ id: a.id, quotes: await a.fetchQuotes() })),
  )

  results.forEach((res, i) => {
    const adapter = ADAPTERS[i]
    if (res.status === 'fulfilled') {
      quotes.push(...res.value.quotes)
      venues.push({
        venueId: adapter.id,
        ok: true,
        marketCount: res.value.quotes.length,
        fetchedAt: Date.now(),
      })
      console.log(`  ok    ${adapter.id.padEnd(13)} ${res.value.quotes.length} markets`)
    } else {
      const error = res.reason?.message ?? String(res.reason)
      venues.push({ venueId: adapter.id, ok: false, error, marketCount: 0, fetchedAt: null })
      console.log(`  FAIL  ${adapter.id.padEnd(13)} ${error}`)
    }
  })

  const snapshot = {
    generatedAt: quotes.length ? Date.now() : null,
    venues,
    quotes,
  }

  await mkdir(dirname(OUT), { recursive: true })
  await writeFile(OUT, JSON.stringify(snapshot, null, 2) + '\n')

  const okCount = venues.filter((v) => v.ok).length
  console.log(
    `\n${quotes.length} quotes from ${okCount}/${ADAPTERS.length} venues in ` +
      `${Date.now() - started}ms → ${OUT}`,
  )

  if (!quotes.length) {
    console.error('\nNo adapter returned quotes. Snapshot written with generatedAt: null so the')
    console.error('desk shows NO DATA rather than anything misleading.')
    process.exit(1)
  }
}

run().catch((err) => {
  console.error(err)
  process.exit(1)
})
