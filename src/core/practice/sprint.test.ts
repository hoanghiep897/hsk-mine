import { expect, test } from 'vitest'
import { lessons } from '../content/loadContent'
import { sprintQuestion } from './sprint'

test('không hỏi lại câu vừa hỏi, và luôn có đáp án đúng', () => {
  const { phrases } = lessons[0]
  for (let round = 0; round < 50; round++) {
    const { target, options } = sprintQuestion(phrases, [phrases[0]])
    expect(target).not.toBe(phrases[0])
    expect(options).toContain(target)
    expect(options).toHaveLength(3)
  }
})

test('hỏi hết các câu một lượt rồi mới lặp, sang lượt mới cũng không lặp ngay câu vừa hỏi', () => {
  const phrases = lessons[0].phrases.slice(0, 6)
  for (let game = 0; game < 30; game++) {
    const asked = Array.from({ length: 18 }).reduce<readonly (typeof phrases)[number][]>(
      (list) => [...list, sprintQuestion(phrases, list).target],
      [],
    )
    for (const start of [0, 6, 12]) expect(new Set(asked.slice(start, start + 6)).size).toBe(6)
    expect(asked.every((phrase, index) => phrase !== asked[index - 1])).toBe(true)
  }
})
