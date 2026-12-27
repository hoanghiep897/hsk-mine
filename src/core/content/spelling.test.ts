import { expect, test } from 'vitest'
import patterns from '../../../content/patterns.json'
import recordings from '../../../content/recordings.json'
import { hanziOnly, splitPinyin } from './pinyin'

type Spelled = { hanzi: string; pinyin: string }

const LONGEST_WORD = 3

/** Các câu có thật trong app, nằm lồng nhau trong file nội dung. */
function spelledIn(value: unknown): Spelled[] {
  if (value === null || typeof value !== 'object') return []
  const { hanzi, pinyin } = value as Partial<Spelled>
  const own = typeof hanzi === 'string' && typeof pinyin === 'string' ? [{ hanzi, pinyin }] : []
  return [...own, ...Object.values(value).flatMap(spelledIn)]
}

/** Vị trí bắt đầu của từng từ, tính theo âm tiết; phần tử cuối là độ dài câu. */
const wordStarts = (pinyin: string) => {
  const syllables = splitPinyin(pinyin) ?? []
  return [...syllables.flatMap(({ startsWord }, index) => (startsWord ? [index] : [])), syllables.length]
}

test('một từ chỉ có một cách viết pinyin: không lúc viết liền, lúc viết rời', () => {
  const sentences = spelledIn([recordings, patterns]).map(({ hanzi, pinyin }) => ({ chars: hanziOnly(hanzi), starts: wordStarts(pinyin) }))
  const joined = new Set(
    sentences.flatMap(({ chars, starts }) =>
      starts.slice(0, -1).flatMap((start, index) => (starts[index + 1] - start > 1 ? [chars.slice(start, starts[index + 1]).join('')] : [])),
    ),
  )
  const apart = sentences.flatMap(({ chars, starts }) =>
    chars.flatMap((_, from) =>
      Array.from({ length: LONGEST_WORD - 1 }, (_length, extra) => extra + 2)
        .filter((length) => Array.from({ length: length + 1 }, (_step, step) => from + step).every((at) => starts.includes(at)))
        .map((length) => chars.slice(from, from + length).join('')),
    ),
  )
  expect(sentences.length).toBeGreaterThan(500)
  expect([...new Set(apart)].filter((word) => joined.has(word))).toEqual([])
})
