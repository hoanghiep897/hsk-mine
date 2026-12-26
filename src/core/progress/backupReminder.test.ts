import { expect, test } from 'vitest'
import { REMIND_AFTER_DAYS, snoozedMark, unsavedDays } from './backupReminder'

test('đếm số ngày học chưa nằm trong bản sao lưu nào', () => {
  expect(unsavedDays(9, 2)).toBe(7)
  // Nhập một bản sao lưu cũ thì số ngày học có thể ít hơn mốc đã ghi.
  expect(unsavedDays(2, 9)).toBe(0)
})

test('để sau thì ba ngày học nữa mới nhắc lại', () => {
  const mark = snoozedMark(7)
  expect(unsavedDays(9, mark)).toBeLessThan(REMIND_AFTER_DAYS)
  expect(unsavedDays(10, mark)).toBe(REMIND_AFTER_DAYS)
})
