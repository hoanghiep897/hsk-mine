import { expect, test } from 'vitest'
import { lessons, messages, overheard } from '../../core/content/loadContent'
import { overheardId } from '../../core/practice/overheard'
import { DEFAULT_SETTINGS } from '../../core/progress/backup'
import { GAMES, gamesForToday, lockedUntil } from './games'

const all = lessons.flatMap((lesson) => lesson.phrases)

test('chưa học gì thì chưa gợi ý trò nào', () => {
  expect(gamesForToday([], new Date())).toEqual([])
})

test('mỗi ngày gợi ý một trò, đủ một vòng thì qua hết các trò, trong một ngày thì không đổi', () => {
  const days = Array.from({ length: GAMES.length }, (_, index) => gamesForToday(all, new Date(2026, 0, 1 + index, 9))[0].to)
  expect(new Set(days).size).toBe(GAMES.length)
  expect(gamesForToday(all, new Date(2026, 0, 1, 23))[0].to).toBe(days[0])
})

test('chỉ gợi ý trò đã học đủ câu', () => {
  const learned = lessons[0].phrases
  const days = Array.from({ length: 10 }, (_, index) => gamesForToday(learned, new Date(2026, 0, 1 + index))[0])
  expect(days.every((game) => game.isOpen(learned))).toBe(true)
  expect(days.filter(({ to }) => to === '/nghe-so' || to === '/gioi-thieu')).toEqual([])
})

test('mỗi trò chỉ xuất hiện một lần trong danh sách của ngày', () => {
  const list = gamesForToday(all, new Date(2026, 0, 3))
  expect(new Set(list).size).toBe(GAMES.length)
})

test('trò chưa mở thì biết phải học xong tập mấy', () => {
  const game = (to: string) => GAMES.find((item) => item.to === to)!
  expect(lockedUntil(game('/cuoc-goi'), [])).toBe(3)
  expect(lockedUntil(game('/cuoc-goi'), lessons.slice(0, 3).flatMap(({ phrases }) => phrases))).toBeNull()
  expect(lockedUntil(game('/nghe-so'), [])).toBeNull()
  GAMES.filter((item) => !item.isPlayableEarly).forEach((item) => expect(lockedUntil(item, []), item.title).toBeGreaterThan(0))
})

test('trò có nội dung mới thì đếm phần chưa xem, xem hết thì thôi nhắc', () => {
  const news = (to: string, learned = all, settings = DEFAULT_SETTINGS) => GAMES.find((item) => item.to === to)!.news?.(learned, settings)
  const clips = [...overheard, ...messages]
  expect(news('/nghe-len')).toBe(`${clips.length} đoạn chưa nghe`)
  expect(news('/nghe-len', all, { ...DEFAULT_SETTINGS, heard: clips.slice(1).map(overheardId) })).toBe('1 đoạn chưa nghe')
  expect(news('/nghe-len', all, { ...DEFAULT_SETTINGS, heard: clips.map(overheardId) })).toBeNull()
  expect(news('/nghe-len', [])).toBeNull()
  expect(news('/cuoc-goi')).toMatch(/^\d+ cuộc chưa nghe$/)
  expect(news('/tu-xoay-xo')).toMatch(/^\d+ kết cục chưa gặp$/)
  expect(news('/thu-thach')).toBeNull()
  expect(news('/thu-thach', all, { ...DEFAULT_SETTINGS, bestSprint: 9 })).toContain('Kỷ lục: 9 câu')
})
