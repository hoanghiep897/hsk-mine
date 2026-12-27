import { expect, test } from 'vitest'
import { lessons, messages, overheard } from '../content/loadContent'
import { isOverheardOpen, overheardId, overheardQuestions } from './overheard'

const [first] = overheard
const { phrases } = lessons.find((lesson) => lesson.id === first.lesson)!

test('đoạn chỉ mở khi đã học hết câu của bài', () => {
  expect(isOverheardOpen(first, lessons, [])).toBe(false)
  expect(isOverheardOpen(first, lessons, phrases.slice(1))).toBe(false)
  expect(isOverheardOpen(first, lessons, phrases)).toBe(true)
})

test('mỗi câu hỏi có ba đáp án khác nhau, gồm đáp án đúng', () => {
  for (const { answer, options } of [...overheard, ...messages].flatMap((item) => overheardQuestions(item))) {
    expect(new Set(options).size).toBe(3)
    expect(options).toContain(answer)
  }
})

test('mỗi câu hỏi chỉ ra câu có đáp án, trỏ nhầm thì báo lỗi', () => {
  for (const item of [...overheard, ...messages]) {
    overheardQuestions(item).forEach(({ line }) => expect(item.lines).toContain(line))
  }
  const broken = { ...first, questions: first.questions.map((question) => ({ ...question, line: 'khong-co' })) }
  expect(() => overheardQuestions(broken)).toThrow('khong-co')
})

test('mỗi bài có đúng một đoạn nghe', () => {
  expect(overheard.map((item) => item.lesson)).toEqual(lessons.map((lesson) => lesson.id))
})

test('tin nhắn và loa chỉ có một người nói, mã không trùng với đoạn nào', () => {
  expect(messages.every(({ kind, speakers }) => kind !== 'hoi-thoai' && speakers.length === 1)).toBe(true)
  expect(messages.every(({ lesson }) => lessons.some(({ id }) => id === lesson))).toBe(true)
  const ids = [...overheard, ...messages].map(overheardId)
  expect(new Set(ids).size).toBe(ids.length)
})
