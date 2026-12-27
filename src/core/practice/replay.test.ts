import { expect, test } from 'vitest'
import { lessons, patterns, replies, situations } from '../content/loadContent'
import { patternQuestions } from './patterns'
import { replyQuestions } from './quickReply'
import { situationQuestions } from './situations'

const phrases = lessons.flatMap((lesson) => lesson.phrases)

test('bấm Chơi lại thì không gặp lại câu của lượt vừa rồi khi vẫn còn câu khác', () => {
  for (let round = 0; round < 20; round++) {
    const situation = situationQuestions(situations, lessons, phrases)
    const texts = new Set(situation.map(({ text }) => text))
    expect(situationQuestions(situations, lessons, phrases, situation).some(({ text }) => texts.has(text))).toBe(false)

    const reply = replyQuestions(replies, lessons, phrases)
    const asked = new Set(reply.map(({ prompt, target }) => `${prompt.id} ${target.id}`))
    expect(replyQuestions(replies, lessons, phrases, reply).some(({ prompt, target }) => asked.has(`${prompt.id} ${target.id}`))).toBe(false)

    const learnedIds = new Set(patterns.map((pattern) => pattern.phrase))
    const pattern = patternQuestions(patterns, learnedIds)
    const ids = new Set(pattern.map(({ id }) => id))
    expect(patternQuestions(patterns, learnedIds, { previous: pattern }).some(({ id }) => ids.has(id))).toBe(false)
  }
})

test('chỉ còn câu cũ thì vẫn đủ câu để chơi', () => {
  const first = situationQuestions(situations, lessons, lessons[0].phrases)
  expect(situationQuestions(situations, lessons, lessons[0].phrases, first)).toHaveLength(first.length)
})
