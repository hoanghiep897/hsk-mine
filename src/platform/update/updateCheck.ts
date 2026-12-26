type Updatable = { update(): Promise<unknown> }
type Page = Pick<Document, 'visibilityState' | 'addEventListener'>

const CHECK_EVERY_MS = 60 * 60 * 1000

/**
 * App trên điện thoại nằm nền nhiều ngày mà không tải lại, nên trình duyệt không tự tìm bản mới.
 * Mỗi lần quay lại app thì hỏi máy chủ, nhiều nhất một lần mỗi giờ.
 */
export function checkWhenReturning(registration: Updatable, page: Page = document): void {
  let checkedAt = Date.now()
  page.addEventListener('visibilitychange', () => {
    if (page.visibilityState !== 'visible' || Date.now() - checkedAt < CHECK_EVERY_MS) return
    checkedAt = Date.now()
    // Không có mạng thì thôi, lần sau hỏi lại.
    registration.update().catch((cause: unknown) => console.warn('Chưa kiểm tra được bản mới', cause))
  })
}
