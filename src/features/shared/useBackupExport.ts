import { useLearner } from '../../app/learner'
import { useServices } from '../../app/services'
import { serializeBackup } from '../../core/progress/backup'
import { calendarKey } from '../../core/progress/studyDay'

const JSON_TYPE = 'application/json'

/** Xuất file sao lưu và ghi nhớ đã sao lưu tới ngày học thứ mấy. Trả về false khi người học không lưu. */
export function useBackupExport(): () => Promise<boolean> {
  const { cards, lessons, days, settings, updateSettings } = useLearner()
  const { files } = useServices()
  return async () => {
    const now = new Date()
    const savedDays = days.length
    const text = serializeBackup({ cards, lessons, days, settings: { ...settings, savedDays } }, now)
    const isSaved = await files.save(new File([text], `nghe-noi-${calendarKey(now)}.json`, { type: JSON_TYPE }))
    if (isSaved) updateSettings({ savedDays })
    return isSaved
  }
}
