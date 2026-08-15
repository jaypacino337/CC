/** Minimal fetch helper: timeout, bounded retry, JSON only. */

export class HttpError extends Error {
  constructor(url, status, body) {
    super(`${url} → HTTP ${status}${body ? ` — ${String(body).slice(0, 200)}` : ''}`)
    this.name = 'HttpError'
    this.status = status
  }
}

export async function getJson(url, { timeoutMs = 10_000, retries = 2, headers = {} } = {}) {
  let lastErr
  for (let attempt = 0; attempt <= retries; attempt++) {
    const ac = new AbortController()
    const timer = setTimeout(() => ac.abort(), timeoutMs)
    try {
      const res = await fetch(url, {
        signal: ac.signal,
        headers: { accept: 'application/json', ...headers },
      })
      if (!res.ok) throw new HttpError(url, res.status, await res.text().catch(() => ''))
      return await res.json()
    } catch (err) {
      lastErr = err
      // Do not retry a definitive rejection — the endpoint is wrong, not flaky.
      if (err instanceof HttpError && err.status >= 400 && err.status < 500 && err.status !== 429) {
        throw err
      }
      if (attempt < retries) await sleep(500 * 2 ** attempt)
    } finally {
      clearTimeout(timer)
    }
  }
  throw lastErr
}

export const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

/** Marker thrown by adapters whose endpoint has not been confirmed yet. */
export class NeedsEndpointError extends Error {
  constructor(venue, what) {
    super(
      `${venue}: ${what}. No confirmed endpoint — this adapter is a stub. ` +
        `Fill it in from the venue's API docs, then flip ENDPOINT_STATUS to 'documented'.`,
    )
    this.name = 'NeedsEndpointError'
  }
}
