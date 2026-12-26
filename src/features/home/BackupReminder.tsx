import { useLearner } from '../../app/learner'
import { REMIND_AFTER_DAYS, snoozedMark, unsavedDays } from '../../core/progress/backupReminder'
import { Button } from '../../ui/Button'
import { useBackupExport } from '../shared/useBackupExport'

/** Tiến độ chỉ nằm trên máy, nên nhắc người học cất một bản trước khi có quá nhiều thứ để mất. */
export function BackupReminder() {
  const { days, settings, updateSettings } = useLearner()
  const exportFile = useBackupExport()
  const count = unsavedDays(days.length, settings.savedDays)
  if (count < REMIND_AFTER_DAYS) return null
  return (
    <section className="mt-5 rounded-3xl bg-surface p-4">
      <h2 className="text-lg font-bold">{count} ngày học chưa được sao lưu</h2>
      <p className="text-base text-muted">Tiến độ chỉ nằm trên máy này. Cất một file vào iCloud hoặc Google Drive cho chắc.</p>
      <div className="mt-3 flex gap-2">
        <Button variant="secondary" className="flex-1" onClick={() => void exportFile()}>
          Xuất file
        </Button>
        <Button variant="quiet" onClick={() => updateSettings({ savedDays: snoozedMark(days.length) })}>
          Để sau
        </Button>
      </div>
    </section>
  )
}
