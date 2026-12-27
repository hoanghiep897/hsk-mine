/** Ngày học mới bắt đầu lúc 4 giờ sáng: học tới quá nửa đêm vẫn là buổi học của ngày hôm trước. */
export const DAY_START_HOUR = 4

/** Lùi đồng hồ để lấy đúng ngày học của một thời điểm. */
export function toStudyDate(date: Date): Date {
  const [year, month, day] = [date.getFullYear(), date.getMonth(), date.getDate()]
  return new Date(year, month, day, date.getHours() - DAY_START_HOUR, date.getMinutes(), date.getSeconds(), date.getMilliseconds())
}

/** 4 giờ sáng của ngày học chứa thời điểm này, hoặc của ngày học sau đó `daysLater` ngày. */
export function studyMorning(date: Date, daysLater = 0): Date {
  const start = toStudyDate(date)
  return new Date(start.getFullYear(), start.getMonth(), start.getDate() + daysLater, DAY_START_HOUR)
}

/** Ngày trên lịch theo giờ địa phương, dạng YYYY-MM-DD. */
export function calendarKey(date: Date): string {
  const pad = (value: number) => String(value).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

/** Ngày học, dạng YYYY-MM-DD. */
export function dayKey(date: Date): string {
  return calendarKey(toStudyDate(date))
}

const DAY_MS = 86_400_000
/** Số thứ tự của ngày học, tăng đúng 1 mỗi ngày. Dùng để xoay vòng nội dung theo ngày. */
export const dayNumber = (date: Date): number => Date.parse(dayKey(date)) / DAY_MS
