import { build, joinWords, word, wordsBelow100, type SpokenNumber, type Word } from './spokenNumber'

/** Theo thứ tự của tiếng Trung: 星期一 đứng đầu và là thứ Hai. */
export const WEEKDAYS = ['Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy', 'Chủ nhật'] as const
const SUNDAY = WEEKDAYS.length - 1
/** Dừng ở 28 để tháng nào cũng có thật. */
const LAST_DAY = 28

export const ALL_DATES = Array.from({ length: 12 * LAST_DAY }, (_, index) => [Math.floor(index / LAST_DAY) + 1, (index % LAST_DAY) + 1] as const)

export function sayWeekday(day: number): SpokenNumber {
  const last: Word = day === SUNDAY ? word('天', 'tiān') : wordsBelow100(day + 1)
  return build(WEEKDAYS[day], WEEKDAYS[day], [joinWords(word('星期', 'xīng', 'qī'), last)])
}

/** Tiếng Trung nói tháng trước ngày sau, đáp án viết kiểu Việt Nam: 五月八号 là 8/5. 一 trong tháng và ngày giữ thanh 1. */
export function sayDate(month: number, day: number): SpokenNumber {
  const words = [joinWords(wordsBelow100(month), word('月', 'yuè')), wordsBelow100(day), word('号', 'hào')]
  return build(`${day}/${month}`, `Ngày ${day} tháng ${month}`, words)
}
