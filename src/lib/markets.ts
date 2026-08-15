/**
 * Market classification.
 *
 * Asset class is a first-class dimension on this desk because the strategy is
 * not uniform across it. Crypto majors are the most arbitraged funding markets
 * in existence and their dislocations are correspondingly thin. RWA and equity
 * perps on pre-token venues are newer, carry fewer arbitrageurs, and are where
 * negative-carry positions actually show up — which is the whole point when
 * you are farming OI rather than harvesting yield.
 *
 * This is a HEURISTIC on the ticker string, not authoritative venue metadata.
 * Venues do not publish a consistent asset-class field, so until an adapter can
 * report one, symbols are matched against the lists below and anything
 * unrecognised is `unknown` rather than being guessed into a bucket. If a
 * venue does expose a class, the adapter should set it and this classifier
 * should be bypassed.
 */

export type AssetClass = 'crypto' | 'equity' | 'commodity' | 'index' | 'fx' | 'unknown'

/** RWA is the union of the non-crypto classes — the ones with a closing bell. */
export const RWA_CLASSES: AssetClass[] = ['equity', 'commodity', 'index', 'fx']

export const isRwa = (c: AssetClass): boolean => RWA_CLASSES.includes(c)

const CRYPTO = new Set([
  'BTC', 'XBT', 'ETH', 'SOL', 'BNB', 'XRP', 'DOGE', 'ADA', 'AVAX', 'LINK', 'DOT', 'MATIC',
  'POL', 'TRX', 'LTC', 'BCH', 'NEAR', 'APT', 'SUI', 'SEI', 'TIA', 'INJ', 'ARB', 'OP',
  'HYPE', 'WIF', 'BONK', 'PEPE', 'SHIB', 'JUP', 'JTO', 'PYTH', 'RNDR', 'RENDER', 'FTM',
  'ATOM', 'FIL', 'ICP', 'IMX', 'STX', 'ORDI', 'ENA', 'ETHFI', 'EIGEN', 'W', 'TON', 'KAS',
  'MON', 'BERA', 'S', 'MOVE', 'ME', 'PENGU', 'TRUMP', 'VIRTUAL', 'AI16Z', 'AAVE', 'UNI',
  'MKR', 'CRV', 'LDO', 'SNX', 'COMP', 'SUSHI', 'GMX', 'DYDX', 'PENDLE', 'ONDO',
])

const EQUITY = new Set([
  'AAPL', 'MSFT', 'NVDA', 'TSLA', 'AMZN', 'GOOG', 'GOOGL', 'META', 'NFLX', 'AMD', 'INTC',
  'CRM', 'ORCL', 'ADBE', 'AVGO', 'MU', 'QCOM', 'PLTR', 'COIN', 'HOOD', 'MSTR', 'SQ',
  'PYPL', 'SHOP', 'UBER', 'ABNB', 'DIS', 'BA', 'JPM', 'GS', 'BAC', 'V', 'MA', 'WMT',
  'COST', 'PEP', 'KO', 'MCD', 'NKE', 'XOM', 'CVX', 'PFE', 'JNJ', 'LLY', 'UNH', 'SMCI',
  'ARM', 'DELL', 'TSM', 'BABA', 'RIVN', 'LCID', 'SOFI', 'RBLX', 'SNAP', 'PINS', 'SPOT',
])

const INDEX = new Set([
  'SPY', 'SPX', 'ES', 'QQQ', 'NDX', 'NQ', 'IWM', 'RUT', 'DIA', 'DJI', 'VIX', 'VXX',
  'EEM', 'EFA', 'ARKK', 'SMH', 'XLF', 'XLE', 'XLK', 'TLT', 'HYG', 'IEF', 'GLDM',
])

const COMMODITY = new Set([
  'XAU', 'GOLD', 'GLD', 'XAG', 'SILVER', 'SLV', 'WTI', 'OIL', 'CL', 'BRENT', 'USO',
  'NG', 'NATGAS', 'COPPER', 'HG', 'PLATINUM', 'XPT', 'PALLADIUM', 'XPD', 'CORN',
  'WHEAT', 'URA', 'UNG',
])

const FX = new Set([
  'EUR', 'GBP', 'JPY', 'CHF', 'AUD', 'CAD', 'NZD', 'CNH', 'MXN', 'EURUSD', 'GBPUSD',
  'USDJPY', 'DXY',
])

/**
 * Strip the decorations venues add: `BTC-PERP`, `BTC/USD`, `kPEPE`, `SPYon`.
 * The `on` suffix is Ondo's tokenized-equity convention (SPYon, QQQon).
 */
export function baseSymbol(market: string): string {
  let s = market.toUpperCase().trim()
  s = s.replace(/[-_/]?(PERP|PERPETUAL|SWAP|USDT|USDC|USD|PUSD)$/g, '')
  s = s.replace(/^(K|1000|10000)/, '')
  s = s.replace(/ON$/, (m, ...rest) => {
    // Only strip a trailing "ON" when what remains is a known RWA ticker,
    // so MOON/TON style names are not mangled into something else.
    const stem = String(rest[rest.length - 1]).slice(0, -2)
    return EQUITY.has(stem) || INDEX.has(stem) || COMMODITY.has(stem) ? '' : m
  })
  return s.replace(/[-_/]/g, '')
}

export function classify(market: string): AssetClass {
  const s = baseSymbol(market)
  if (CRYPTO.has(s)) return 'crypto'
  if (EQUITY.has(s)) return 'equity'
  if (INDEX.has(s)) return 'index'
  if (COMMODITY.has(s)) return 'commodity'
  if (FX.has(s)) return 'fx'
  return 'unknown'
}

export const CLASS_LABEL: Record<AssetClass, string> = {
  crypto: 'CRYPTO',
  equity: 'EQUITY',
  commodity: 'COMMODITY',
  index: 'INDEX',
  fx: 'FX',
  unknown: 'UNCLASSIFIED',
}
