import { expect, test } from 'vitest'
import { lessons } from '../content/loadContent'
import { replyOptions } from './reply'

test('lượt nào cũng có 3 câu khác nghĩa, trong đó có câu đúng', () => {
  for (const lesson of lessons) {
    for (const line of lesson.dialogue.lines.filter((item) => item.role === lesson.dialogue.learnerRole)) {
      const options = replyOptions(lesson, line)
      expect(options).toContain(line)
      expect(new Set(options.map((option) => option.meaning)).size).toBe(3)
    }
  }
})
