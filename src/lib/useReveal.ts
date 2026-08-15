import { useEffect, useState } from 'react'

/** Fades an element in the first time it scrolls into view. */
export function useReveal<T extends HTMLElement>() {
  const [el, setEl] = useState<T | null>(null)
  const [shown, setShown] = useState(false)

  useEffect(() => {
    if (!el || shown) return
    if (!('IntersectionObserver' in window)) {
      setShown(true)
      return
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setShown(true)
          io.disconnect()
        }
      },
      { rootMargin: '0px 0px -12% 0px' },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [el, shown])

  return { ref: setEl, shown }
}
