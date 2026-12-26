import { expect, test } from 'vitest'
import { patterns } from '../content/loadContent'
import { buildSentence, PATTERN_ROUND, patternQuestions } from './patterns'

const find = (id: string) => patterns.find((item) => item.id === id)!

test('ghép từ vào giữa khung: chữ, pinyin, nghĩa', () => {
  const pattern = find('di-ung')
  expect(buildSentence(pattern, pattern.words[0])).toMatchObject({
    hanzi: '我对虾过敏。', pinyin: 'Wǒ duì xiā guòmǐn.', meaning: 'Tôi dị ứng với tôm.',
  })
})

test('từ đứng đầu câu thì viết hoa và biến điệu phía sau dời theo số âm tiết', () => {
  const pattern = find('o-dau')
  expect(buildSentence(pattern, pattern.words[0])).toMatchObject({
    pinyin: 'Chāoshì zài nǎlǐ?', meaning: 'Siêu thị ở đâu?', sandhi: [{ index: 3, spoken: 'ná', rule: '3-3' }],
  })
})

test('chỉ hỏi khung có câu gốc đã học', () => {
  expect(patternQuestions(patterns, new Set())).toEqual([])
  const questions = patternQuestions(patterns, new Set(['l01-toi-la-nguoi-viet']))
  expect(questions).toHaveLength(5)
  expect(questions.every((item) => item.phraseId === 'l01-toi-la-nguoi-viet')).toBe(true)
})

test('đủ khung thì một lượt không lặp khung nào', () => {
  const questions = patternQuestions(patterns, new Set(patterns.map((item) => item.phrase)))
  expect(questions).toHaveLength(PATTERN_ROUND)
  expect(new Set(questions.map((item) => item.phraseId)).size).toBe(PATTERN_ROUND)
})
