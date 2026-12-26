import { expect, test } from 'vitest'
import { lessons } from '../../core/content/loadContent'
import { GAMES, gamesForToday } from './games'

const all = lessons.flatMap((lesson) => lesson.phrases)

test('chưa học gì thì chưa gợi ý trò nào', () => {
  expect(gamesForToday([], new Date())).toEqual([])
})

test('năm ngày liền gợi ý đủ năm trò, trong một ngày thì không đổi', () => {
  const days = Array.from({ length: GAMES.length }, (_, index) => gamesForToday(all, new Date(2026, 0, 1 + index, 9))[0].to)
  expect(new Set(days).size).toBe(GAMES.length)
  expect(gamesForToday(all, new Date(2026, 0, 1, 23))[0].to).toBe(days[0])
})

test('chỉ gợi ý trò đã học đủ câu', () => {
  const learned = lessons[0].phrases
  const days = Array.from({ length: 10 }, (_, index) => gamesForToday(learned, new Date(2026, 0, 1 + index))[0])
  expect(days.every((game) => game.isOpen(learned))).toBe(true)
  expect(days.some((game) => game.to === '/nghe-so')).toBe(false)
})

test('mỗi trò chỉ xuất hiện một lần trong danh sách của ngày', () => {
  const list = gamesForToday(all, new Date(2026, 0, 3))
  expect(new Set(list).size).toBe(GAMES.length)
})
