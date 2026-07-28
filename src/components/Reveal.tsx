import type { ReactNode } from 'react'
import { useReveal } from '../lib/useProtocol'

/** Fades a section in the first time it scrolls into view. */
export function Reveal({ children, id }: { children: ReactNode; id?: string }) {
  const { ref, shown } = useReveal<HTMLDivElement>()
  return (
    <div id={id} ref={ref} className={`section reveal${shown ? ' in' : ''}`}>
      {children}
    </div>
  )
}
