import { useEffect, useRef, type RefObject } from 'react'

/** Còn ở trên màn hình không. Dùng sau `await`, vì người học có thể đã rời đi. */
export function useIsMounted(): RefObject<boolean> {
  const isMounted = useRef(true)
  useEffect(() => {
    isMounted.current = true
    return () => {
      isMounted.current = false
    }
  }, [])
  return isMounted
}
