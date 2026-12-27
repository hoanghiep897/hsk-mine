import { expect, test } from 'vitest'
import { calls, lessons, lineIndex } from '../content/loadContent'
import { validateCalls } from '../content/validateMissions'
import { isCallWaiting, nextCall, openCalls } from './calls'

const learnedUpTo = (order: number) => lessons.filter((lesson) => lesson.order <= order).flatMap(({ phrases }) => phrases)
const noon = new Date(2026, 2, 5, 12)

test('chỉ gọi tới khi đã học hết các câu trong cuộc gọi', () => {
  expect(openCalls(calls, lineIndex, lessons, learnedUpTo(2))).toEqual([])
  expect(openCalls(calls, lineIndex, lessons, learnedUpTo(3)).map(({ id }) => id)).toEqual(['hen-sang-mai'])
  expect(openCalls(calls, lineIndex, lessons, learnedUpTo(lessons.length))).toHaveLength(calls.length)
})

test('ưu tiên cuộc chưa nghe, nghe hết thì mỗi ngày một cuộc khác', () => {
  const open = calls.slice(0, 3)
  expect(nextCall(open, [open[0].id], noon)).toBe(open[1])
  const all = open.map(({ id }) => id)
  const tomorrow = new Date(2026, 2, 6, 12)
  expect(nextCall(open, all, noon)).not.toBe(nextCall(open, all, tomorrow))
  expect(nextCall([], [], noon)).toBeUndefined()
})

test('mỗi ngày học chỉ tự gọi một lần, ngày mới tính từ 4 giờ sáng', () => {
  expect(isCallWaiting(null, noon)).toBe(true)
  expect(isCallWaiting('2026-03-05', noon)).toBe(false)
  expect(isCallWaiting('2026-03-05', new Date(2026, 2, 6, 2))).toBe(false)
  expect(isCallWaiting('2026-03-05', new Date(2026, 2, 6, 8))).toBe(true)
})

test('báo lỗi khi cuộc gọi trỏ tới câu không có hoặc trùng mã', () => {
  const ids = [...lineIndex.keys()]
  expect(validateCalls(calls, ids)).toEqual([])
  const broken = { ...calls[0], turns: [{ ...calls[0].turns[0], say: 'khong-co' }, ...calls[0].turns.slice(1)] }
  expect(validateCalls([broken, calls[0]], ids).map(({ message }) => message)).toEqual(['câu "khong-co" không tồn tại', 'mã bị trùng'])
})
