import { expect, test } from 'vitest'
import { addStudyTime, durationLabel, lastWeek, parseStudyLog, studyMinutes, type StudyLog } from './studyTime'

const MINUTE = 60_000
// Thứ Tư.
const now = new Date(2026, 0, 7, 20)

test('cộng dồn trong ngày, tuần tính từ thứ Hai', () => {
  const log: StudyLog = { '2026-01-04': 50 * MINUTE, '2026-01-05': 10 * MINUTE }
  const next = addStudyTime(addStudyTime(log, now, 90_000), now, 90_000)
  expect(studyMinutes(next, now)).toEqual({ today: 3, week: 13 })
  expect(log).toEqual({ '2026-01-04': 50 * MINUTE, '2026-01-05': 10 * MINUTE })
})

test('học quá nửa đêm vẫn tính cho hôm trước, Chủ nhật vẫn thuộc tuần cũ', () => {
  const log = addStudyTime({}, new Date(2026, 0, 12, 1), 5 * MINUTE)
  expect(Object.keys(log)).toEqual(['2026-01-11'])
  expect(studyMinutes({ ...log, '2026-01-05': MINUTE }, new Date(2026, 0, 12, 1))).toEqual({ today: 5, week: 6 })
  expect(studyMinutes(log, new Date(2026, 0, 12, 9))).toEqual({ today: 0, week: 0 })
})

test('chỉ giữ mười bốn ngày gần nhất, bản lưu hỏng thì đếm lại', () => {
  const log = Array.from({ length: 20 }, (_, at) => new Date(2026, 0, 1 + at, 9)).reduce((all, day) => addStudyTime(all, day, MINUTE), {} as StudyLog)
  expect(Object.keys(log)).toHaveLength(14)
  expect(Object.keys(log)[0]).toBe('2026-01-07')
  for (const broken of [null, 'x', { homnay: 3 }, { '2026-01-05': -1 }]) expect(parseStudyLog(broken)).toEqual({})
})

test('đọc số phút thành giờ phút', () => {
  expect([0, 25, 60, 65].map(durationLabel)).toEqual(['0 phút', '25 phút', '1 giờ', '1 giờ 5 phút'])
})

test('thứ Hai thì tổng kết tuần trước, ngày khác hoặc tuần trước không học thì thôi', () => {
  const days = ['2026-01-04', '2026-01-05', '2026-01-07', '2026-01-11']
  const log: StudyLog = { '2026-01-04': 50 * MINUTE, '2026-01-05': 10 * MINUTE, '2026-01-11': 20 * MINUTE, '2026-01-12': 5 * MINUTE }
  expect(lastWeek(days, log, new Date(2026, 0, 12, 9))).toEqual({ days: 3, minutes: 30 })
  expect(lastWeek(days, {}, new Date(2026, 0, 12, 9))).toEqual({ days: 3, minutes: 0 })
  expect(lastWeek(days, log, new Date(2026, 0, 12, 2))).toBeNull()
  expect(lastWeek(days, log, new Date(2026, 0, 13, 9))).toBeNull()
  expect(lastWeek([], log, new Date(2026, 0, 12, 9))).toBeNull()
})
