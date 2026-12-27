import { expect, test } from 'vitest'
import { lessons } from '../content/loadContent'
import { talkLines, type Talk } from './talks'

const talks: readonly Talk[] = lessons.map(({ id, order, title, dialogue }) => ({
  id, order, title, lines: dialogue.lines.map((line) => ({ ...line, speaker: line.role })),
}))

test('đoạn của tập mới nhất đứng đầu, lời trong đoạn giữ đúng thứ tự', () => {
  const [first, second] = talks
  expect(talkLines([first, second]).map(({ id }) => id)).toEqual([...second.lines, ...first.lines].map(({ id }) => id))
  expect(talkLines([])).toEqual([])
})

test('các đoạn cũ đổi thứ tự mỗi lần, không đoạn nào bị thiếu', () => {
  const orderOf = (random: () => number) => [...new Set(talkLines(talks, random).map(({ talk }) => talk.order))]
  const rising = (() => { let value = 0; return () => (value += 1) })()
  const falling = (() => { let value = 0; return () => (value -= 1) })()
  const [first, second] = [orderOf(rising), orderOf(falling)]
  expect(first[0]).toBe(talks.length)
  expect(second[0]).toBe(talks.length)
  expect(first).not.toEqual(second)
  expect(first.toSorted()).toEqual(second.toSorted())
})

test('mỗi câu biết ai đang nói, và giữ giọng của từng người', () => {
  const [talk] = talks
  const lines = talkLines([talk])
  expect(lines.map(({ speaker }) => speaker)).toEqual(talk.lines.map(({ speaker }) => speaker))
  expect(lines.every((line) => 'pitch' in line)).toBe(true)
})
