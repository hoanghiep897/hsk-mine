import { dayKey } from './progress'

const DAY_MS = 86_400_000

/** Nói thời điểm sắp tới theo cách quen tai: "hôm nay lúc 20:15", "ngày mai lúc 07:00". */
export function whenLabel(date: Date, now: Date): string {
  const time = date.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })
  const midnight = (value: Date) => Date.parse(`${dayKey(value)}T00:00:00Z`)
  const days = Math.round((midnight(date) - midnight(now)) / DAY_MS)
  if (days <= 0) return `hôm nay lúc ${time}`
  if (days === 1) return `ngày mai lúc ${time}`
  return `${days} ngày nữa`
}
