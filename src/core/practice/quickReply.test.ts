import { expect, test } from 'vitest'
import { lessons, replies } from '../content/loadContent'
import { validateReplies } from '../content/validate'
import { MIN_REPLIES, REPLY_ROUND, replyQuestions } from './quickReply'

const phrasesOf = (count: number) => lessons.slice(0, count).flatMap((lesson) => lesson.phrases)

test('học xong tập đầu là đủ câu để chơi, chưa học thì chưa có câu nào', () => {
  expect(replyQuestions(replies, lessons, [])).toEqual([])
  expect(replyQuestions(replies, lessons, phrasesOf(1)).length).toBeGreaterThanOrEqual(MIN_REPLIES)
})

test('chỉ dùng câu của những bài đã học hết', () => {
  const partly = phrasesOf(3).slice(0, -1)
  for (let round = 0; round < 30; round++) {
    const questions = replyQuestions(replies, lessons, partly)
    expect(questions).toHaveLength(REPLY_ROUND)
    questions.forEach(({ prompt, target, options }) => {
      expect(options).toHaveLength(3)
      expect(options).toContain(target)
      expect([prompt, ...options].every(({ id }) => /^l0[12]-/.test(id))).toBe(true)
    })
  }
})

test('người nói câu gợi luôn là người kia, không phải Minh', () => {
  const mine = lessons.flatMap(({ dialogue }) => dialogue.lines.filter((line) => line.role === dialogue.learnerRole)).map(({ id }) => id)
  expect(replies.filter(({ prompt }) => mine.includes(prompt))).toEqual([])
})

test('bộ kiểm tra bắt được câu lạ, câu dùng hai lần và lượt trùng', () => {
  const item = { prompt: 'a', reply: 'b', wrong: ['b', 'la'] }
  expect(validateReplies([item, item], ['a', 'b']).map((issue) => issue.message)).toEqual(
    expect.arrayContaining(['câu "la" không tồn tại', 'câu "b" bị dùng hai lần', 'có hai lượt đáp']),
  )
})
