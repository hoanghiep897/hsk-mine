import { z } from 'zod'
import { weekDays } from './progress'
import { dayKey, toStudyDate } from './studyDay'

/** Số mili giây học của từng ngày, theo khóa ngày học. */
const studyLogSchema = z.record(z.iso.date(), z.number().nonnegative())
export type StudyLog = Readonly<z.infer<typeof studyLogSchema>>

/** Chỉ hiện tuần này, nên giữ hai tuần là đủ. */
const KEPT_DAYS = 14
const MINUTE_MS = 60_000
const HOUR_MINUTES = 60

/** Đọc bản đã lưu. Hỏng hoặc chưa có thì đếm lại từ đầu. */
export function parseStudyLog(value: unknown): StudyLog {
  const parsed = studyLogSchema.safeParse(value)
  return parsed.success ? parsed.data : {}
}

export function addStudyTime(log: StudyLog, now: Date, milliseconds: number): StudyLog {
  const today = dayKey(now)
  const next = { ...log, [today]: (log[today] ?? 0) + milliseconds }
  return Object.fromEntries(Object.entries(next).toSorted(([a], [b]) => a.localeCompare(b)).slice(-KEPT_DAYS))
}

/** Số phút tròn đã học hôm nay và từ thứ Hai tuần này. */
export function studyMinutes(log: StudyLog, now: Date): { today: number; week: number } {
  const date = toStudyDate(now)
  const monday = new Date(date.getFullYear(), date.getMonth(), date.getDate() - ((date.getDay() + 6) % 7), 12)
  const [first, today] = [dayKey(monday), dayKey(now)]
  const total = Object.entries(log).reduce((sum, [day, spent]) => (day >= first && day <= today ? sum + spent : sum), 0)
  return { today: Math.floor((log[today] ?? 0) / MINUTE_MS), week: Math.floor(total / MINUTE_MS) }
}

/** Số ngày và số phút đã học của tuần trước, chỉ có vào thứ Hai: lúc đó tuần mới trống trơn, dễ thấy như mất hết công. */
export function lastWeek(days: readonly string[], log: StudyLog, now: Date): { days: number; minutes: number } | null {
  const today = toStudyDate(now)
  if (today.getDay() !== 1) return null
  const sunday = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 1, 12)
  const studied = weekDays(days, sunday).filter(({ isStudied }) => isStudied).length
  return studied === 0 ? null : { days: studied, minutes: studyMinutes(log, sunday).week }
}

/** "25 phút", "1 giờ", "1 giờ 5 phút". */
export function durationLabel(minutes: number): string {
  const [hours, rest] = [Math.floor(minutes / HOUR_MINUTES), minutes % HOUR_MINUTES]
  return [hours > 0 && `${hours} giờ`, (rest > 0 || hours === 0) && `${rest} phút`].filter(Boolean).join(' ')
}
