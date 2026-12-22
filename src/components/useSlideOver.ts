import { useEffect, useState } from 'react'

export const SLIDE_MS = 200

/**
 * Mount/unmount timing for a slide-over panel: mounts off-screen, slides in on the next frame,
 * and stays mounted for the slide-out before unmounting.
 */
export function useSlideOver(open: boolean) {
  const [mounted, setMounted] = useState(open)
  const [entered, setEntered] = useState(false)

  useEffect(() => {
    if (open) {
      setMounted(true)
      let inner = 0
      const outer = requestAnimationFrame(() => {
        inner = requestAnimationFrame(() => setEntered(true))
      })
      return () => {
        cancelAnimationFrame(outer)
        cancelAnimationFrame(inner)
      }
    }
    setEntered(false)
    const timer = setTimeout(() => setMounted(false), SLIDE_MS)
    return () => clearTimeout(timer)
  }, [open])

  return { mounted, entered }
}
