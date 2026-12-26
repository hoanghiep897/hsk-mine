import { isAndroid, isAppleMobile, isInsideOtherApp } from '../device'

/** trong-app: đang mở trong Zalo, Facebook…, phải chuyển sang trình duyệt trước. nut: trình duyệt cho cài bằng một nút bấm. iphone, android, khac: người dùng tự làm theo hướng dẫn. */
export type InstallWay = 'da-cai' | 'trong-app' | 'nut' | 'iphone' | 'android' | 'khac'

export interface Installer {
  way(): InstallWay
  /** Báo khi cách cài thay đổi. Gọi hàm trả về để thôi nghe. */
  subscribe(onChange: () => void): () => void
  /** Mở hộp thoại cài của trình duyệt. Chỉ có tác dụng khi way() là 'nut'. */
  install(): Promise<void>
}

/** TypeScript chưa có kiểu cho sự kiện này vì mới chỉ có ở Chrome và Edge. */
type InstallPromptEvent = Event & { prompt(): Promise<unknown> }

function isStandalone(): boolean {
  const isLaunchedFromIphone = (navigator as Navigator & { standalone?: boolean }).standalone === true
  return isLaunchedFromIphone || matchMedia('(display-mode: standalone)').matches
}

/** Phải tạo ngay lúc mở app: trình duyệt chỉ báo cho cài đúng một lần, rất sớm. */
export function createInstaller(): Installer {
  let offer: InstallPromptEvent | null = null
  let isInstalled = isStandalone()
  const listeners = new Set<() => void>()
  const notify = () => listeners.forEach((listener) => listener())

  addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault()
    offer = event as InstallPromptEvent
    notify()
  })
  addEventListener('appinstalled', () => {
    offer = null
    isInstalled = true
    notify()
  })
  return {
    way() {
      if (isInstalled) return 'da-cai'
      if (isInsideOtherApp()) return 'trong-app'
      if (offer) return 'nut'
      if (isAppleMobile()) return 'iphone'
      return isAndroid() ? 'android' : 'khac'
    },
    subscribe(onChange) {
      listeners.add(onChange)
      return () => void listeners.delete(onChange)
    },
    async install() {
      const current = offer
      if (!current) return
      // Mỗi lời mời chỉ dùng được một lần.
      offer = null
      try {
        await current.prompt()
      } catch (cause) {
        console.warn('Không mở được hộp thoại cài app', cause)
      }
      notify()
    },
  }
}
