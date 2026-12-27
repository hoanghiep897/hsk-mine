import { expect, test } from 'vitest'
import { lessons, situations } from '../content/loadContent'
import { validateSituations } from '../content/validate'
import { SITUATION_ROUND, situationQuestions } from './situations'

const phrases = lessons.flatMap((lesson) => lesson.phrases)

test('đáp án nhiễu không bao giờ là câu cũng hợp tình huống', () => {
  for (let round = 0; round < 50; round++) {
    const questions = situationQuestions(situations, lessons, phrases)
    expect(questions).toHaveLength(SITUATION_ROUND)
    questions.forEach(({ text, target, options }) => {
      const { alsoFits } = situations.find((item) => item.text === text)!
      expect(options).toHaveLength(3)
      expect(options).toContain(target)
      expect(options.some((option) => alsoFits.includes(option.id))).toBe(false)
      const episode = lessons.find((lesson) => lesson.phrases.includes(target))!.phrases
      expect(options.filter((option) => episode.includes(option)).length, text).toBeGreaterThanOrEqual(2)
    })
  }
})

test('chỉ hỏi câu đã học, và mỗi bài có ít nhất bốn tình huống', () => {
  expect(situationQuestions(situations, lessons, [])).toEqual([])
  lessons.forEach((lesson) => {
    const learned = new Set(lesson.phrases)
    const questions = situationQuestions(situations, lessons, lesson.phrases)
    expect(questions.length, lesson.id).toBeGreaterThanOrEqual(4)
    expect(questions.every(({ target }) => learned.has(target))).toBe(true)
  })
})

test('bộ kiểm tra bắt được câu không tồn tại và tình huống trùng', () => {
  const item = { phrase: 'a', text: 'x', alsoFits: ['a', 'la'] }
  expect(validateSituations([item, item], ['a']).map((issue) => issue.message)).toEqual(
    expect.arrayContaining(['câu "la" không tồn tại', 'alsoFits không được chứa chính câu đó', 'có hai tình huống']),
  )
})
