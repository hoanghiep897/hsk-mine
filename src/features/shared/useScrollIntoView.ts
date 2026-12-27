import { useEffect, useRef, type RefObject } from 'react'

/** Phần mới hiện ra nằm dưới nút bấm, có thể bị thanh dưới cùng che mất. */
export function useScrollIntoView(trigger: unknown): RefObject<HTMLDivElement | null> {
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (trigger) box.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
  }, [trigger])
  return box
}
