import { expect, test } from 'vitest'
import { lessons, overheard } from './loadContent'

/** Chênh ít hơn mức này thì tai khó phân biệt. */
const CLEAR_GAP = 0.08
const gapOf = (pitches: readonly (number | undefined)[]) => {
  const values = pitches.map((pitch) => pitch ?? 1)
  return Math.max(...values) - Math.min(...values)
}

test('hai người trong mọi đoạn hội thoại có giọng cao thấp khác nhau, nhưng không méo tiếng', () => {
  const talks = [
    ...lessons.map(({ id, dialogue }) => ({ id, pitches: dialogue.lines.map((line) => line.pitch) })),
    ...overheard.map(({ lesson, lines }) => ({ id: `nghe lén ${lesson}`, pitches: lines.map((line) => line.pitch) })),
  ]
  expect(talks.filter(({ pitches }) => gapOf(pitches) < CLEAR_GAP).map(({ id }) => id)).toEqual([])
  expect(talks.flatMap(({ pitches }) => pitches).every((pitch) => pitch !== undefined && pitch >= 0.7 && pitch <= 1.2)).toBe(true)
})
