import { isAppleMobile } from '../device'

export interface FileSaver {
  /** false khi người dùng đóng bảng chia sẻ mà không lưu. */
  save(file: File): Promise<boolean>
}

const REVOKE_AFTER_MS = 10_000

function download(file: File) {
  const url = URL.createObjectURL(file)
  const link = Object.assign(document.createElement('a'), { href: url, download: file.name })
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), REVOKE_AFTER_MS)
}

const isCancelled = (cause: unknown) => cause instanceof DOMException && cause.name === 'AbortError'

/**
 * Trên iPhone, app đã thêm vào màn hình chính không tải file xuống theo cách thường được, nên mở bảng chia sẻ để
 * người dùng chọn "Lưu vào Tệp". Các máy khác thì tải xuống.
 */
export function createFileSaver(): FileSaver {
  return {
    async save(file) {
      if (isAppleMobile() && navigator.canShare?.({ files: [file] })) {
        try {
          await navigator.share({ files: [file] })
          return true
        } catch (cause) {
          if (isCancelled(cause)) return false
          console.warn('Không mở được bảng chia sẻ, chuyển sang tải xuống', cause)
        }
      }
      download(file)
      return true
    },
  }
}
