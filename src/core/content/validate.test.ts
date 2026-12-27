import { describe, expect, test } from 'vitest'
import { splitPinyin, toneOf, toSyllables } from './pinyin'
import { findDuplicates, validateSpoken } from './validate'

const texts = (pinyin: string) => splitPinyin(pinyin)?.map((part) => part.text)

describe('splitPinyin', () => {
  test.each([
    ['nǐ hǎo', ['nǐ', 'hǎo']],
    ['Wǒ shì Yuènán rén.', ['Wǒ', 'shì', 'Yuè', 'nán', 'rén']],
    ['Nǐ jiào shénme míngzi?', ['Nǐ', 'jiào', 'shén', 'me', 'míng', 'zi']],
    ['hěn gāoxìng rènshi nǐ', ['hěn', 'gāo', 'xìng', 'rèn', 'shi', 'nǐ']],
    ["Xī'ān", ['Xī', 'ān']],
    ['nǚ’ér'.replace('’', "'"), ['nǚ', 'ér']],
    ['shàngwǔ jiǔ diǎn', ['shàng', 'wǔ', 'jiǔ', 'diǎn']],
  ])('tách %s', (input, expected) => {
    expect(texts(input)).toEqual(expected)
  })

  test('trả về null khi không phải pinyin', () => {
    expect(splitPinyin('xyz')).toBeNull()
  })
})

test('splitPinyin giữ dấu câu sau âm tiết cuối của từ', () => {
  const marks = splitPinyin('Wǒ hěn hǎo, nǐ ne?')?.map((part) => part.punctuation)
  expect(marks).toEqual(['', '', ',', '', '?'])
})

describe('toneOf', () => {
  test.each([['mā', 1], ['má', 2], ['mǎ', 3], ['mà', 4], ['ma', 5], ['nǚ', 3], ['Ā', 1]])('%s là thanh %i', (s, tone) => {
    expect(toneOf(s)).toBe(tone)
  })
})

test('toSyllables giữ thanh gốc và ghi riêng thanh đọc thật', () => {
  const [first, second] = toSyllables('nǐ hǎo', [{ index: 0, spoken: 'ní', rule: '3-3' }])
  expect(first).toMatchObject({ text: 'nǐ', tone: 3, spoken: 'ní', spokenTone: 2, hasSandhi: true })
  expect(second).toMatchObject({ tone: 3, hasSandhi: false })
})

describe('validateSpoken', () => {
  const messages = (hanzi: string, pinyin: string, sandhi: Parameters<typeof validateSpoken>[1]['sandhi'] = []) =>
    validateSpoken('x', { hanzi, pinyin, sandhi })

  test('chấp nhận câu đúng', () => {
    expect(messages('你好', 'nǐ hǎo', [{ index: 0, spoken: 'ní', rule: '3-3' }])).toEqual([])
    expect(messages('不客气', 'bù kèqi', [{ index: 0, spoken: 'bú', rule: 'bu-4' }])).toEqual([])
  })
  test('báo lỗi khi thiếu chú thích 3-3', () => {
    expect(messages('你好', 'nǐ hǎo')[0].message).toContain('3-3')
  })
  test('không bắt 3-3 qua dấu câu', () => {
    expect(messages('很好，你呢？', 'hěn hǎo, nǐ ne?', [{ index: 0, spoken: 'hén', rule: '3-3' }])).toEqual([])
    expect(messages('好，你', 'hǎo, nǐ')).toEqual([])
  })
  test('báo lỗi khi thiếu chú thích 不 trước thanh 4', () => {
    expect(messages('不客气', 'bù kèqi')[0]).toMatchObject({ level: 'error' })
    expect(messages('不好', 'bù hǎo')).toEqual([])
  })
  test('chỉ cảnh báo với 一', () => {
    expect(messages('一八', 'yī bā')[0].level).toBe('warning')
  })
  test('不 thanh nhẹ và 一 trong tên ngày thì không cần chú thích', () => {
    expect(messages('一月一号', 'yīyuè yī hào')).toEqual([])
    expect(messages('是不是', 'shì bu shì')).toEqual([])
    expect(messages('下周一见', 'xià zhōuyī jiàn')).toEqual([])
  })
  test('báo lỗi khi thiếu dấu thanh, lệch số âm tiết, sai chú thích', () => {
    expect(messages('你好', 'ni hao')[0].message).toContain('thiếu dấu thanh')
    expect(messages('你好吗', 'nǐ hǎo')[0].message).toContain('3 chữ Hán')
    expect(messages('你好', 'nǐ hǎo', [{ index: 0, spoken: 'hé', rule: '3-3' }])[0].message).toContain('không khớp')
    expect(messages('你好', 'nǐ hǎo', [{ index: 0, spoken: 'nì', rule: '3-3' }])[0].message).toContain('sai thanh')
    expect(messages('你好', 'nǐ hǎo', [{ index: 9, spoken: 'ní', rule: '3-3' }])[0].message).toContain('ngoài câu')
  })
})

test('findDuplicates liệt kê mỗi id trùng một lần', () => {
  expect(findDuplicates(['a', 'b', 'a', 'a'])).toEqual(['a'])
})
