import { expect, test } from 'vitest'
import { lessons, patterns } from '../content/loadContent'
import { CLOSE_ROUND, closeQuestions, isCloseListeningOpen, soundLikeness } from './closeListening'

const idsThrough = (order: number) =>
  new Set(lessons.filter((lesson) => lesson.order <= order).flatMap(({ phrases }) => phrases.map(({ id }) => id)))
const everyone = idsThrough(24)

test('âm càng gần nhau thì điểm càng cao', () => {
  expect(soundLikeness('bēizi', 'bèizi')).toBeGreaterThan(soundLikeness('bēizi', 'dàizi'))
  expect(soundLikeness('dàizi', 'bēizi')).toBeGreaterThan(soundLikeness('dìtú', 'bēizi'))
  expect(soundLikeness('sān', 'shān')).toBeGreaterThan(soundLikeness('sān', 'liǎng'))
})

test('mỗi câu hỏi có ba từ khác nhau, đặt vào cùng một khung', () => {
  for (let round = 0; round < 30; round++) {
    const questions = closeQuestions(patterns, everyone)
    expect(questions).toHaveLength(CLOSE_ROUND)
    for (const { target, options } of questions) {
      expect(options).toContain(target)
      expect(options).toHaveLength(3)
      expect(new Set(options.map(({ word }) => word.pinyin)).size).toBe(3)
      expect(new Set(options.map(({ word }) => word.meaning)).size).toBe(3)
      expect(new Set(options.map(({ pattern }) => pattern.id)).size).toBe(1)
    }
  }
})

test('đề bài chừa trống đúng chỗ của từ cần nghe', () => {
  const xin = patterns.filter(({ id }) => id === 'cho-toi-xin')
  const [question] = closeQuestions(xin, everyone)
  expect(question.prompt).toBe('Cho tôi xin …')
})

test('đủ khung thì không hỏi hai câu cùng khung trong một lượt', () => {
  const questions = closeQuestions(patterns, everyone)
  expect(new Set(questions.map(({ target }) => target.pattern.id)).size).toBe(CLOSE_ROUND)
})

test('chơi tiếp thì không gặp lại câu vừa hỏi', () => {
  const previous = closeQuestions(patterns, idsThrough(4))
  const asked = new Set(previous.map(({ target }) => target.id))
  const next = closeQuestions(patterns, idsThrough(4), { previous })
  expect(next.filter(({ target }) => asked.has(target.id))).toEqual([])
})

test('phải học đủ vài khung câu mới mở, và mở thì đủ câu cho cả lượt', () => {
  expect(isCloseListeningOpen(patterns, idsThrough(0))).toBe(false)
  const first = lessons.find(({ order }) => isCloseListeningOpen(patterns, idsThrough(order)))
  expect(first?.order).toBeLessThanOrEqual(4)
  expect(closeQuestions(patterns, idsThrough(first?.order ?? 0))).toHaveLength(CLOSE_ROUND)
})
