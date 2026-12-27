import { useEffect } from 'react'
import { useRouteError } from 'react-router'
import { useBackupExport } from '../features/shared/useBackupExport'
import { Button } from '../ui/Button'

/** Hiện khi một màn hình bị lỗi, thay cho trang trắng. */
export function ErrorScreen() {
  const error = useRouteError()
  const exportBackup = useBackupExport()
  useEffect(() => console.error('Màn hình bị lỗi', error), [error])
  const reopen = () => {
    location.hash = '#/'
    location.reload()
  }
  return (
    <main className="mx-auto flex min-h-dvh max-w-lg flex-col justify-center px-5">
      <h1 className="text-3xl font-bold">App gặp lỗi</h1>
      <p className="mt-2 mb-6 text-xl">Tiến độ của bạn vẫn còn trên máy. Mở lại app là học tiếp được.</p>
      <Button onClick={reopen}>Mở lại app</Button>
      {/* Mở lại mà vẫn lỗi thì ít nhất còn mang được tiến độ ra ngoài. */}
      <Button variant="quiet" className="mt-2" onClick={() => void exportBackup()}>
        Vẫn lỗi? Xuất file sao lưu
      </Button>
    </main>
  )
}
