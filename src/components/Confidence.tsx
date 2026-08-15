import type { ReactNode } from 'react'
import {
  CONFIDENCE_BLURB,
  CONFIDENCE_LABEL,
  type Confidence,
  type Fact,
} from '../lib/venues'

export function ConfBadge({ c }: { c: Confidence }) {
  return (
    <span className={`conf ${c}`} title={CONFIDENCE_BLURB[c]}>
      {CONFIDENCE_LABEL[c]}
    </span>
  )
}

/**
 * Renders a Fact with its provenance attached.
 *
 * A null value prints "unknown" rather than an em dash or a blank — the reader
 * should be able to tell the difference between "we looked and there is no
 * number" and "this cell failed to render".
 */
export function FactValue<T>({
  fact,
  render,
}: {
  fact: Fact<T>
  render?: (v: T) => ReactNode
}) {
  return (
    <div>
      <div className="fact">
        {fact.value === null ? (
          <span className="v unknown">unknown</span>
        ) : (
          <span className="v">{render ? render(fact.value) : String(fact.value)}</span>
        )}
        <ConfBadge c={fact.confidence} />
        {fact.source && (
          <a
            className="mono-sig"
            href={fact.source}
            target="_blank"
            rel="noreferrer noopener"
            title={fact.source}
          >
            src
          </a>
        )}
      </div>
      {fact.note && <div className="fact-note">{fact.note}</div>}
    </div>
  )
}

export function SpecRow<T>({
  label,
  fact,
  render,
}: {
  label: string
  fact: Fact<T>
  render?: (v: T) => ReactNode
}) {
  return (
    <div className="spec">
      <span className="k">{label}</span>
      <FactValue fact={fact} render={render} />
    </div>
  )
}
