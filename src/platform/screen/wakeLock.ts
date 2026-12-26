export interface ScreenAwake {
  /** Giữ màn hình sáng. Gọi hàm trả về để thôi giữ. */
  keepOn(): () => void
}

type Lock = Pick<WakeLockSentinel, 'release'>
type WakeLockSource = { request(type: 'screen'): Promise<Lock> }

const warn = (cause: unknown) => console.warn('Không giữ được màn hình sáng', cause)

type Page = Pick<Document, 'visibilityState' | 'addEventListener' | 'removeEventListener'>

/** Trình duyệt không hỗ trợ thì màn hình tắt như thường, app vẫn chạy. */
export function createScreenAwake(
  source: WakeLockSource | undefined = globalThis.navigator?.wakeLock,
  page: Page | undefined = globalThis.document,
): ScreenAwake {
  return {
    keepOn() {
      if (!source) return () => undefined
      const request = () =>
        source.request('screen').catch((cause: unknown) => {
          warn(cause)
          return null
        })
      const held = { lock: request() }
      // Trình duyệt tự nhả khóa khi app bị ẩn, nên quay lại thì phải xin lại.
      const renew = () => {
        if (page?.visibilityState === 'visible') held.lock = request()
      }
      page?.addEventListener('visibilitychange', renew)
      return () => {
        page?.removeEventListener('visibilitychange', renew)
        void held.lock.then((lock) => lock?.release()).catch(warn)
      }
    },
  }
}
