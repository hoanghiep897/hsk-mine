import { createContext, useCallback, useContext, useEffect, useEffectEvent, useLayoutEffect, type MouseEvent } from 'react'
import { useBlocker, useLocation, useNavigate } from 'react-router'

/**
 * Các trang đã qua, xếp theo thứ tự trong lịch sử của trình duyệt. Nhờ vậy nút Đóng và link "Về…" lùi lại đúng trang
 * cũ thay vì mở thêm trang mới, và nút back của điện thoại không đưa người học vào lại bài vừa đóng.
 */
export type Trail = { paths: readonly (string | undefined)[]; isLeaving: boolean }
export const createTrail = (): Trail => ({ paths: [], isLeaving: false })
export const TrailContext = createContext<Trail>(createTrail())

/** react-router ghi thứ tự của trang vào history.state. */
function currentIndex(): number {
  const state: unknown = history.state
  return typeof state === 'object' && state !== null && 'idx' in state && typeof state.idx === 'number' ? state.idx : 0
}

/** Ghi lại trang đang mở. Đặt một lần ở gốc app. */
export function TrailRecorder() {
  const trail = useContext(TrailContext)
  const { pathname, key } = useLocation()
  useLayoutEffect(() => {
    const index = currentIndex()
    const before = Array.from({ length: index }, (_, at) => trail.paths[at])
    trail.paths = [...before, pathname]
    trail.isLeaving = false
  }, [trail, pathname, key])
  return null
}

type Leaving = {
  /** Về một trang: đã đi qua thì lùi lại, chưa thì thay trang hiện tại. */
  leaveTo(path: string): void
  /** Lùi về trang ngay trước đó. Mở thẳng từ ngoài vào thì về trang `fallback`. */
  goBack(fallback: string): void
}

export function useLeave(): Leaving {
  const trail = useContext(TrailContext)
  const navigate = useNavigate()
  const move = useCallback(
    (steps: number, fallback: string) => {
      // Chạm đúp mà lùi hai lần thì văng ra khỏi app.
      if (trail.isLeaving) return
      trail.isLeaving = true
      void (steps < 0 ? navigate(steps) : navigate(fallback, { replace: true }))
    },
    [navigate, trail],
  )
  return {
    leaveTo(path) {
      const index = currentIndex()
      const at = trail.paths.slice(0, index).lastIndexOf(path)
      move(at === -1 ? 0 : at - index, path)
    },
    goBack: (fallback) => move(currentIndex() > 0 ? -1 : 0, fallback),
  }
}

/** Chặn link mở trang mới để tự điều hướng. Vẫn để yên khi người dùng muốn mở tab khác. */
export function onPlainClick(action: () => void) {
  return (event: MouseEvent) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey) return
    event.preventDefault()
    action()
  }
}

/** Bấm hay vuốt back trên điện thoại thì chạy `onBack` thay vì rời trang. */
export function useSystemBack(onBack: (() => void) | undefined) {
  const trail = useContext(TrailContext)
  const blocker = useBlocker(({ historyAction }) => onBack !== undefined && historyAction === 'POP' && !trail.isLeaving)
  const handle = useEffectEvent(() => {
    blocker.reset?.()
    onBack?.()
  })
  // Chỉ phụ thuộc trạng thái: mỗi lần back chạy đúng một lần, dù `onBack` đổi ngay sau đó.
  useEffect(() => {
    if (blocker.state === 'blocked') handle()
  }, [blocker.state])
}
