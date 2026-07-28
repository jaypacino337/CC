import type { ReactNode } from 'react'

type Accent = 'blue' | 'red' | 'amber' | 'green'

interface PanelProps {
  title: string
  accent?: Accent
  meta?: ReactNode
  children: ReactNode
  flush?: boolean
  className?: string
}

export function Panel({
  title,
  accent = 'blue',
  meta,
  children,
  flush,
  className = '',
}: PanelProps) {
  return (
    <section className={`panel ${className}`}>
      <header className="panel-head">
        <span className={`bar ${accent}`} />
        <h3>{title}</h3>
        {meta && <span className="meta">{meta}</span>}
      </header>
      <div className={`panel-body${flush ? ' flush' : ''}`}>{children}</div>
    </section>
  )
}

export function SectionHead({
  index,
  title,
  sub,
}: {
  index: string
  title: string
  sub?: string
}) {
  return (
    <div className="section-head">
      <span className="idx">{index}</span>
      <h2>{title}</h2>
      {sub && <span className="sub">{sub}</span>}
    </div>
  )
}
