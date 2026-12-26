/** Cứ thêm chừng này ngày học mà chưa sao lưu thì nhắc. */
export const REMIND_AFTER_DAYS = 7
/** Bấm "Để sau" thì nhắc lại sau chừng này ngày học. */
const SNOOZE_DAYS = 3

/** `savedDays` là số ngày đã học ở lần sao lưu gần nhất. */
export function unsavedDays(studiedDays: number, savedDays: number): number {
  return Math.max(0, studiedDays - savedDays)
}

export function snoozedMark(studiedDays: number): number {
  return Math.max(0, studiedDays - REMIND_AFTER_DAYS + SNOOZE_DAYS)
}
