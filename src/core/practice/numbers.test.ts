import { pinyin } from 'pinyin-pro'
import { describe, expect, test } from 'vitest'
import { hanziOnly, splitPinyin } from '../content/pinyin'
import { validateSpoken } from '../content/validate'
import { ALL_DATES, sayDate, sayWeekday, WEEKDAYS } from './dates'
import { BIG_PRICES, NUMBER_KINDS, NUMBER_ROUND, numberQuestions, sayBigPrice, sayNumber, sayPhone, sayPrice, sayTime, TIME_MINUTES } from './numbers'

const range = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, index) => from + index)
const values = [...range(1, 99), ...range(1, 9).map((value) => value * 100)]
const everything = [
  ...values.map(sayNumber),
  ...values.map(sayPrice),
  ...BIG_PRICES.map(sayBigPrice),
  ...range(1, 12).flatMap((hour) => TIME_MINUTES.map((minute) => sayTime(hour, minute))),
  ...WEEKDAYS.map((_, day) => sayWeekday(day)),
  ...ALL_DATES.map(([month, day]) => sayDate(month, day)),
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
    [sayWeekday(2), '星期三', 'xīngqīsān'],
    [sayWeekday(6), '星期天', 'xīngqītiān'],
    [sayDate(12, 1), '十二月一号', "shí'èryuè yī hào"],
    [sayPhone([0, 1, 5, 2]), '零幺五二', 'líng yāo wǔ èr'],
  ])('%o', (spoken, hanzi, written) => {
    expect(spoken).toMatchObject({ hanzi, pinyin: written })
  })
})

test.each(NUMBER_KINDS)('lượt %s có đủ câu, không trùng, đáp án nhiễu khác đáp án đúng', (kind) => {
  for (let round = 0; round < 30; round++) {
    const questions = numberQuestions(kind)
    expect(questions).toHaveLength(NUMBER_ROUND)
    expect(new Set(questions.map(({ target }) => target.answer)).size).toBe(NUMBER_ROUND)
    if (kind !== 'gio' && kind !== 'ngay') continue
    questions.forEach(({ target, options }) => {
      expect(options).toContain(target)
      expect(new Set(options.map((option) => option.answer)).size).toBe(4)
    })
  }
})

test('thứ và ngày viết theo kiểu Việt Nam: 星期三 là thứ Tư, 五月八号 là 8/5', () => {
  expect(sayWeekday(2).answer).toBe('Thứ Tư')
  expect(sayDate(5, 8)).toMatchObject({ hanzi: '五月八号', answer: '8/5', meaning: 'Ngày 8 tháng 5' })
})

test('số điện thoại có bốn số, không có hai thanh 3 đứng liền', () => {
  for (let round = 0; round < 30; round++) {
    numberQuestions('dien-thoai').forEach(({ target }) => {
      expect(target.answer).toMatch(/^\d{4}$/)
      expect(target.answer).not.toMatch(/[59]{2}/)
    })
  }
})
