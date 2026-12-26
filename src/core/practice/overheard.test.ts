import { expect, test } from 'vitest'
import { lessons, overheard } from '../content/loadContent'
import { isOverheardOpen, overheardQuestions } from './overheard'

const [first] = overheard
const { phrases } = lessons.find((lesson) => lesson.id === first.lesson)!

test('đoạn chỉ mở khi đã học hết câu của bài', () => {
  expect(isOverheardOpen(first, lessons, [])).toBe(false)
  expect(isOverheardOpen(first, lessons, phrases.slice(1))).toBe(false)
  expect(isOverheardOpen(first, lessons, phrases)).toBe(true)
})

test('mỗi câu hỏi có ba đáp án khác nhau, gồm đáp án đúng', () => {
  for (const { answer, options } of overheard.flatMap((item) => overheardQuestions(item))) {
    expect(new Set(options).size).toBe(3)
    expect(options).toContain(answer)
  }
})

test('mỗi bài có đúng một đoạn nghe', () => {
  expect(overheard.map((item) => item.lesson)).toEqual(lessons.map((lesson) => lesson.id))
})
