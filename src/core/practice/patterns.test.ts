import { expect, test } from 'vitest'
import { findPhrase, patterns } from '../content/loadContent'
import { buildSentence, countUnsaid, fitsPattern, PATTERN_ROUND, patternQuestions, withRoundSaid, type SaidSentences } from './patterns'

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
  expect(questions).toHaveLength(PATTERN_ROUND)
  expect(questions.every((item) => item.phraseId === 'l01-toi-la-nguoi-viet')).toBe(true)
})

test('đủ khung thì một lượt không lặp khung nào', () => {
  const questions = patternQuestions(patterns, new Set(patterns.map((item) => item.phrase)))
  expect(questions).toHaveLength(PATTERN_ROUND)
  expect(new Set(questions.map((item) => item.phraseId)).size).toBe(PATTERN_ROUND)
})

test('nhận ra câu gốc cùng khung hay khác khung', () => {
  expect(fitsPattern(find('di-ung'), '我对花生过敏。')).toBe(true)
  expect(fitsPattern(find('lay-mau'), '我买两个。')).toBe(false)
  // Chỗ trống phải có chữ.
  expect(fitsPattern(find('toi-la'), '我是。')).toBe(false)
})

test('câu mẫu cùng khung với câu hỏi nhưng khác từ', () => {
  const learned = new Set(patterns.map((item) => item.phrase))
  for (const { pattern, sentence, example } of patternQuestions(patterns, learned)) {
    expect(fitsPattern(pattern, example.hanzi)).toBe(true)
    expect(example.hanzi).not.toBe(sentence.hanzi)
  }
})

test('khung nào cũng gắn với một câu có thật, mỗi câu chỉ một khung', () => {
  expect(patterns.filter(({ phrase }) => !findPhrase(phrase))).toEqual([])
  expect(new Set(patterns.map(({ phrase }) => phrase)).size).toBe(patterns.length)
})

test('câu còn vấp gặp lại trước, tối đa nửa lượt, phần còn lại là câu chưa thử', () => {
  const learned = new Set(patterns.map((item) => item.phrase))
  const total = countUnsaid(patterns, learned, {})
  const asked = Array.from({ length: 3 }, (_, at) => patternQuestions(patterns, learned, { said: {}, random: () => at / 3 })).flat()
  const said = withRoundSaid({}, asked, asked.slice(0, 6))
  expect(countUnsaid(patterns, learned, said)).toBe(total - Object.keys(said).length)
  const next = patternQuestions(patterns, learned, { said })
  expect(new Set(next.map(({ id }) => id)).size).toBe(PATTERN_ROUND)
  expect(next.filter(({ id }) => said[id] === 'vap')).toHaveLength(PATTERN_ROUND / 2)
  expect(next.filter(({ id }) => said[id] === undefined)).toHaveLength(PATTERN_ROUND / 2)
})

test('nói trơn rồi thì thôi nhắc; vừa chơi xong thì chưa hỏi lại ngay', () => {
  const learned = new Set(patterns.map((item) => item.phrase))
  const first = patternQuestions(patterns, learned)
  const said: SaidSentences = withRoundSaid({}, first, first)
  const second = patternQuestions(patterns, learned, { said, previous: first })
  expect(second.some(({ id }) => first.some((item) => item.id === id))).toBe(false)
  expect(Object.values(withRoundSaid(said, first, []))).toEqual(first.map(() => 'tron'))
})
