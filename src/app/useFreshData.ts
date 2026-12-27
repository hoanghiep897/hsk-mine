import { useEffect, type RefObject } from 'react'
import type { Snapshot } from '../core/progress/backup'
import type { ProgressStore } from '../platform/storage/progressStore'

type Options = {
  store: ProgressStore | null
  latest: RefObject<Snapshot>
  /** Còn thứ chưa ghi được xuống kho thì không đọc lại, vì sẽ mất phần đó. */
  hasUnsaved: () => boolean
  onChange: (fresh: Snapshot) => void
}

/**
 * Quay lại app thì đọc lại kho. App đã cài và tab trình duyệt trên Android dùng chung kho,
 * nên bản mở từ trước sẽ ghi đè tiến độ của bản kia nếu cứ giữ dữ liệu cũ.
 */
export function useFreshData({ store, latest, hasUnsaved, onChange }: Options) {
  useEffect(() => {
    if (!store) return
    const refresh = async () => {
      if (document.visibilityState !== 'visible' || hasUnsaved()) return
      const before = latest.current
      try {
        const fresh = await store.load()
        // Người học vừa bấm gì đó trong lúc đang đọc thì bản đọc được đã cũ.
        const isStale = latest.current !== before || hasUnsaved()
        if (!isStale && JSON.stringify(fresh) !== JSON.stringify(before)) onChange(fresh)
      } catch (cause) {
        console.warn('Không đọc lại được tiến độ, dùng tiếp bản đang có', cause)
      }
    }
    const onVisible = () => void refresh()
    document.addEventListener('visibilitychange', onVisible)
    return () => document.removeEventListener('visibilitychange', onVisible)
  }, [store, latest, hasUnsaved, onChange])
}
