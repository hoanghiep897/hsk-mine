import { useLearner } from '../../app/learner'
import { serializeBackup } from '../../core/progress/backup'
import { dayKey } from '../../core/progress/progress'

const JSON_TYPE = 'application/json'
const REVOKE_AFTER_MS = 10_000

function download(file: File) {
  const url = URL.createObjectURL(file)
  const link = Object.assign(document.createElement('a'), { href: url, download: file.name })
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), REVOKE_AFTER_MS)
}

/** Xuất file sao lưu và ghi nhớ đã sao lưu tới ngày học thứ mấy. */
export function useBackupExport(): () => void {
  const { cards, lessons, days, settings, updateSettings } = useLearner()
  return () => {
    const now = new Date()
    const savedDays = days.length
    const text = serializeBackup({ cards, lessons, days, settings: { ...settings, savedDays } }, now)
    download(new File([text], `nghe-noi-${dayKey(now)}.json`, { type: JSON_TYPE }))
    updateSettings({ savedDays })
  }
}
