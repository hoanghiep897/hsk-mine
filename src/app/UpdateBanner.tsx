import { useRegisterSW } from 'virtual:pwa-register/react'
import { Button } from '../ui/Button'

/** Không tự tải lại, để không cắt ngang lúc đang luyện. */
export function UpdateBanner() {
  const {
    needRefresh: [needsRefresh],
    updateServiceWorker,
  } = useRegisterSW({ onRegisterError: (cause: unknown) => console.error('Không bật được chế độ offline', cause) })
  if (!needsRefresh) return null
  return (
    <div role="status" className="flex items-center justify-between gap-3 bg-sunken px-5 py-2">
      <p>Có bản mới của app.</p>
      <Button variant="quiet" onClick={() => void updateServiceWorker(true)}>
        Tải lại
      </Button>
    </div>
  )
}
