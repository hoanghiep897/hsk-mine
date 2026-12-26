import { pinyin } from 'pinyin-pro'
import { describe, expect, test } from 'vitest'
import { hanziOnly, splitPinyin } from '../content/pinyin'
import { validateSpoken } from '../content/validate'
import { BIG_PRICES, NUMBER_KINDS, NUMBER_ROUND, numberQuestions, sayBigPrice, sayNumber, sayPrice, sayTime, TIME_MINUTES } from './numbers'

const range = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, index) => from + index)
const values = [...range(1, 99), ...range(1, 9).map((value) => value * 100)]
const everything = [
  ...values.map(sayNumber),
  ...values.map(sayPrice),
  ...BIG_PRICES.map(sayBigPrice),
  ...range(1, 12).flatMap((hour) => TIME_MINUTES.map((minute) => sayTime(hour, minute))),
]

describe('đọc số', () => {
  test('mọi số, giá, giờ đều qua bộ kiểm tra pinyin và biến điệu', () => {
    const issues = everything.flatMap((item) => validateSpoken(item.hanzi, { ...item, sandhi: [...item.sandhi] }))
    expect(issues).toEqual([])
  })
  test('pinyin khớp với từ điển pinyin-pro', () => {
    const wrong = everything.filter((item) => {
      const mine = splitPinyin(item.pinyin)?.map((part) => part.text).join(' ')
      return mine !== pinyin(hanziOnly(item.hanzi).join(''), { toneSandhi: false })
    })
    expect(wrong.map((item) => `${item.hanzi} ${item.pinyin}`)).toEqual([])
  })
  test.each([
    [sayNumber(12), '十二', "shí'èr"],
    [sayNumber(20), '二十', 'èrshí'],
    [sayNumber(200), '两百', 'liǎngbǎi'],
    [sayPrice(2), '两块', 'liǎng kuài'],
    [sayPrice(22), '二十二块', "èrshí'èr kuài"],
    [sayBigPrice(128), '一百二十八块', 'yībǎi èrshíbā kuài'],
    [sayBigPrice(205), '两百零五块', 'liǎngbǎi líng wǔ kuài'],
    [sayTime(2, 30), '两点半', 'liǎng diǎn bàn'],
    [sayTime(12, 15), '十二点一刻', "shí'èr diǎn yīkè"],
    [sayTime(3, 5), '三点零五分', 'sān diǎn líng wǔ fēn'],
  ])('%o', (spoken, hanzi, written) => {
    expect(spoken).toMatchObject({ hanzi, pinyin: written })
  })
})

test.each(NUMBER_KINDS)('lượt %s có đủ câu, không trùng, đáp án nhiễu khác đáp án đúng', (kind) => {
  for (let round = 0; round < 30; round++) {
    const questions = numberQuestions(kind)
    expect(questions).toHaveLength(NUMBER_ROUND)
    expect(new Set(questions.map(({ target }) => target.answer)).size).toBe(NUMBER_ROUND)
    if (kind !== 'gio') continue
    questions.forEach(({ target, options }) => {
      expect(options).toContain(target)
      expect(new Set(options.map((option) => option.answer)).size).toBe(4)
    })
  }
})
