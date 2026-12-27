import { expect, test } from 'vitest'
import { calendarKey, dayKey, studyMorning } from './studyDay'
import { currentStreak, weekDays } from './progress'

const lateSunday = new Date(2026, 2, 2, 0, 30)

test('học quá nửa đêm vẫn tính cho ngày hôm trước, từ 4 giờ sáng mới sang ngày mới', () => {
  expect(dayKey(lateSunday)).toBe('2026-03-01')
  expect(dayKey(new Date(2026, 2, 2, 3, 59))).toBe('2026-03-01')
  expect(dayKey(new Date(2026, 2, 2, 4, 0))).toBe('2026-03-02')
  expect(calendarKey(lateSunday)).toBe('2026-03-02')
})

test('buổi sáng kế tiếp của người học khuya là 4 giờ sáng ngay hôm đó', () => {
  expect(studyMorning(lateSunday, 1)).toEqual(new Date(2026, 2, 2, 4))
  expect(studyMorning(new Date(2026, 2, 1, 21), 1)).toEqual(new Date(2026, 2, 2, 4))
})

test('hôm nào cũng học lúc nửa đêm thì chuỗi ngày không đứt và tuần không lệch', () => {
  const days = ['2026-02-27', '2026-02-28']
  expect(currentStreak(days, lateSunday)).toBe(2)
  expect(currentStreak([...days, dayKey(lateSunday)], lateSunday)).toBe(3)
  expect(weekDays(days, lateSunday).findIndex((day) => day.isToday)).toBe(6)
})
