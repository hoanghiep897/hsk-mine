import { describe, expect, test } from 'vitest'
import { createCards } from '../srs/scheduler'
import { DEFAULT_SETTINGS, parseBackup, serializeBackup, type Snapshot } from './backup'
import { currentStreak, dayKey, extraParts, isLessonDone, nextPathPart, PATH_PARTS, stageProgress, todayLesson, weekDays, withPartDone } from './progress'

const a = { id: 'a', hasToneDrill: true }
const b = { id: 'b', hasToneDrill: false }
const doneAll = (lesson: typeof a) => ({ lessonId: lesson.id, done: [...PATH_PARTS] })

describe('tiến độ bài', () => {
  test('chỉ bài có luyện thanh mới có phần luyện thêm về thanh', () => {
    expect(extraParts(a)).toContain('thanh')
    expect(extraParts(b)).not.toContain('thanh')
  })
  test('đi qua ba chặng rồi tới đóng vai', () => {
    expect(nextPathPart('a', [])).toBe('chang-1')
    expect(nextPathPart('a', [{ lessonId: 'a', done: ['chang-1', 'chang-2', 'chang-3'] }])).toBe('hoi-thoai')
    expect(nextPathPart('a', [doneAll(a)])).toBeUndefined()
  })
  test('tiến độ của bản cũ được tính là đã xong ba chặng', () => {
    expect(nextPathPart('a', [{ lessonId: 'a', done: ['hoc', 'nghe', 'noi'] }])).toBe('hoi-thoai')
    expect(nextPathPart('a', [{ lessonId: 'a', done: ['hoc', 'nghe'] }])).toBe('chang-1')
  })
  test('withPartDone không ghi trùng', () => {
    const once = withPartDone(undefined, 'a', 'nghe')
    expect(withPartDone(once, 'a', 'nghe').done).toEqual(['nghe'])
  })
  test('bài hôm nay là bài đầu tiên chưa xong', () => {
    expect(todayLesson([a, b], [])).toBe(a)
    expect(todayLesson([a, b], [doneAll(a)])).toBe(b)
    expect(todayLesson([a, b], [doneAll(a), doneAll(b)])).toBeUndefined()
    expect(isLessonDone(a, [{ lessonId: 'a', done: ['hoc'] }])).toBe(false)
  })
  test('chặng tính cả bài chưa ra mắt', () => {
    const stage = { id: 's', title: 's', summary: 's', lessons: [{ id: 'a', title: 'a' }, { id: 'sap-co', title: 'x' }] }
    expect(stageProgress(stage, [a], [doneAll(a)])).toEqual({ done: 1, total: 2 })
  })
})

describe('currentStreak', () => {
  const now = new Date(2026, 2, 1, 0, 30)
  test('đếm qua ranh giới tháng', () => {
    expect(currentStreak(['2026-02-27', '2026-02-28', '2026-03-01'], now)).toBe(3)
  })
  test('hôm nay chưa học vẫn giữ chuỗi, bỏ một ngày thì về 0', () => {
    expect(currentStreak(['2026-02-27', '2026-02-28'], now)).toBe(2)
    expect(currentStreak(['2026-02-27'], now)).toBe(0)
    expect(currentStreak([], now)).toBe(0)
  })
  test('dayKey dùng giờ địa phương', () => expect(dayKey(now)).toBe('2026-03-01'))
})

test('weekDays bắt đầu từ thứ Hai, đánh dấu hôm nay', () => {
  // 01/03/2026 là Chủ nhật.
  const week = weekDays(['2026-02-23', '2026-03-01', '2026-03-02'], new Date(2026, 2, 1, 9))
  expect(week.map((day) => day.isStudied)).toEqual([true, false, false, false, false, false, true])
  expect(week.findIndex((day) => day.isToday)).toBe(6)
})

describe('sao lưu', () => {
  const now = new Date('2026-01-01T00:00:00.000Z')
  const data: Snapshot = {
    cards: createCards(['p'], now), lessons: [doneAll(a)], days: ['2026-01-01'], settings: DEFAULT_SETTINGS,
  }
  test('xuất rồi nhập ra đúng dữ liệu cũ', () => {
    expect(parseBackup(serializeBackup(data, now))).toEqual({ ok: true, data, exportedAt: now.toISOString() })
  })
  test('đọc được file sao lưu cũ, chưa có mục âm báo và kỷ lục', () => {
    const old = JSON.parse(serializeBackup(data, now))
    old.data.settings = { theme: 'dark', showHanzi: false }
    expect(parseBackup(JSON.stringify(old))).toMatchObject({
      ok: true, data: { settings: { theme: 'dark', showHanzi: false, sounds: true, bestSprint: 0, today: null } },
    })
  })
  test.each([
    ['không phải JSON', 'abc', 'không phải JSON'],
    ['của app khác', '{"app":"khac"}', 'không phải bản sao lưu'],
    ['hỏng', serializeBackup(data, now).replace('2026-01-01"', 'xx"'), 'bị hỏng'],
  ])('từ chối file %s', (_name, text, message) => {
    expect(parseBackup(text)).toMatchObject({ ok: false, message: expect.stringContaining(message) })
  })
})
