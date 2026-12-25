import { describe, expect, test } from 'vitest'
import { createCards } from '../srs/scheduler'
import { DEFAULT_SETTINGS, parseBackup, serializeBackup, type Snapshot } from './backup'
import { currentStreak, dayKey, isLessonDone, partsOf, stageProgress, todayLesson, withPartDone } from './progress'

const a = { id: 'a', hasToneDrill: true }
const b = { id: 'b', hasToneDrill: false }
const doneAll = (lesson: typeof a) => ({ lessonId: lesson.id, done: partsOf(lesson) })

describe('tiến độ bài', () => {
  test('bài có luyện thanh gồm 5 phần, không thì 4', () => {
    expect(partsOf(a)).toHaveLength(5)
    expect(partsOf(b)).not.toContain('thanh')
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

describe('sao lưu', () => {
  const now = new Date('2026-01-01T00:00:00.000Z')
  const data: Snapshot = {
    cards: createCards(['p'], now), lessons: [doneAll(a)], days: ['2026-01-01'], settings: DEFAULT_SETTINGS,
  }
  test('xuất rồi nhập ra đúng dữ liệu cũ', () => {
    expect(parseBackup(serializeBackup(data, now))).toEqual({ ok: true, data, exportedAt: now.toISOString() })
  })
  test.each([
    ['không phải JSON', 'abc', 'không phải JSON'],
    ['của app khác', '{"app":"khac"}', 'không phải bản sao lưu'],
    ['hỏng', serializeBackup(data, now).replace('2026-01-01"', 'xx"'), 'bị hỏng'],
  ])('từ chối file %s', (_name, text, message) => {
    expect(parseBackup(text)).toMatchObject({ ok: false, message: expect.stringContaining(message) })
  })
})
