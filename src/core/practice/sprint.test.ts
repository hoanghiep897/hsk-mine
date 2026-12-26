import { expect, test } from 'vitest'
import { lessons } from '../content/loadContent'
import { sprintQuestion } from './sprint'

test('không hỏi lại câu vừa hỏi, và luôn có đáp án đúng', () => {
  const { phrases } = lessons[0]
  for (let round = 0; round < 50; round++) {
    const { target, options } = sprintQuestion(phrases, phrases[0])
    expect(target).not.toBe(phrases[0])
    expect(options).toContain(target)
    expect(options).toHaveLength(3)
  }
})
