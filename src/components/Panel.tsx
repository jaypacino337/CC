import type { ReactNode } from 'react'
import { useReveal } from '../lib/useReveal'

type Accent = 'blue' | 'red' | 'amber' | 'green'

export function Panel({
  title,
  accent = 'blue',
  meta,
  children,
  flush,
  className = '',
}: {
  title: string
  accent?: Accent
  meta?: ReactNode
  children: ReactNode
  flush?: boolean
  className?: string
}) {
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
  sub?: ReactNode
}) {
  return (
    <div className="section-head">
      <span className="idx">{index}</span>
      <h2>{title}</h2>
      {sub && <span className="sub">{sub}</span>}
    </div>
  )
}

export function Reveal({ children, id }: { children: ReactNode; id?: string }) {
  const { ref, shown } = useReveal<HTMLDivElement>()
  return (
    <div id={id} ref={ref} className={`section reveal${shown ? ' in' : ''}`}>
      {children}
    </div>
  )
}
