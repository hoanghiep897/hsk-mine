import { useState, type ChangeEvent } from 'react'
import { useLearner } from '../../app/learner'
import { parseBackup, type Snapshot } from '../../core/progress/backup'
import { Button } from '../../ui/Button'
import { Notice } from '../../ui/Notice'
import { useInstallWay } from '../shared/InstallGuide'
import { useBackupExport } from '../shared/useBackupExport'

const MAX_BACKUP_BYTES = 20_000_000
type Message = { text: string; tone: 'info' | 'bad' }
type Pending = { data: Snapshot; exportedAt: string }

export function BackupSection() {
  const { cards, days, restore } = useLearner()
  const exportBackup = useBackupExport()
  const isInSafari = useInstallWay() === 'iphone'
  const [message, setMessage] = useState<Message | null>(null)
  const [pending, setPending] = useState<Pending | null>(null)

  const exportFile = async () => {
    if (!(await exportBackup())) return
    setMessage({ text: 'Đã tạo file sao lưu. Hãy cất ở nơi an toàn, ví dụ iCloud hoặc Google Drive.', tone: 'info' })
  }

  const readFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const input = event.currentTarget
    const file = input.files?.[0]
    if (!file) return
    setPending(null)
    setMessage(null)
    try {
      const parsed = file.size > MAX_BACKUP_BYTES
        ? { ok: false as const, message: 'File quá lớn, không phải bản sao lưu của app.' }
        : parseBackup(await file.text())
      if (parsed.ok) setPending(parsed)
      else setMessage({ text: parsed.message, tone: 'bad' })
    } catch (cause) {
      console.error('Không đọc được file sao lưu', cause)
      setMessage({ text: 'Không đọc được file. Hãy thử chọn lại.', tone: 'bad' })
    } finally {
      input.value = ''
    }
  }

  const confirmRestore = async ({ data }: Pending) => {
    setPending(null)
    const isRestored = await restore(data)
    setMessage(
      isRestored
        ? { text: 'Đã nhập xong tiến độ.', tone: 'info' }
        : { text: 'Không ghi được dữ liệu. Tiến độ hiện tại vẫn giữ nguyên.', tone: 'bad' },
    )
  }

  return (
    <section className="space-y-3">
      <h2 className="text-xl font-bold">Sao lưu</h2>
      <p>
        Tiến độ chỉ nằm trên máy này. {isInSafari && 'Safari có thể xóa dữ liệu của trang web sau 7 ngày không mở, nên hãy cài app. '}
        Thỉnh thoảng hãy xuất một file để phòng mất máy hoặc đổi máy.
      </p>
      <Button variant="secondary" className="w-full" onClick={() => void exportFile()}>
        Xuất file sao lưu
      </Button>
      <label className="flex min-h-14 cursor-pointer items-center justify-center rounded-2xl bg-sunken px-5 text-lg font-bold focus-within:outline-3 focus-within:outline-offset-3 focus-within:outline-brand">
        Nhập file sao lưu
        <input type="file" accept="application/json,.json" className="sr-only" onChange={(event) => void readFile(event)} />
      </label>
      {pending && (
        <Notice title="Thay toàn bộ tiến độ hiện tại?" tone="bad">
          <p>
            Bản sao lưu ngày {new Date(pending.exportedAt).toLocaleDateString('vi-VN')}: {pending.data.cards.length} thẻ,{' '}
            {pending.data.days.length} ngày học. Tiến độ đang có trên máy ({cards.length} thẻ, {days.length} ngày) sẽ mất.
          </p>
          <div className="flex gap-3">
            <Button variant="secondary" className="flex-1" onClick={() => setPending(null)}>
              Hủy
            </Button>
            <Button className="flex-1" onClick={() => void confirmRestore(pending)}>
              Thay
            </Button>
          </div>
        </Notice>
      )}
      {message && <Notice title={message.text} tone={message.tone} />}
    </section>
  )
}
