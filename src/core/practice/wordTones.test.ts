import { expect, test } from 'vitest'
import { patterns } from '../content/loadContent'
import { toneMixesOf, twoSyllableWords, wordToneQuestions } from './wordTones'

const words = twoSyllableWords(patterns)

test('chỉ lấy từ hai âm, có đủ hai thanh rõ, không trùng nhau', () => {
  expect(words.length).toBeGreaterThan(60)
  expect(new Set(words.map(({ hanzi }) => hanzi)).size).toBe(words.length)
  expect(words.every(({ tones }) => tones.length === 2 && tones.every((tone) => tone >= 1 && tone <= 4))).toBe(true)
  // Hai thanh 3 liền nhau đọc y như 2 rồi 3, hỏi thì không có đáp án đúng duy nhất.
  expect(words.some(({ tones }) => tones.join() === '3,3')).toBe(false)
})

test('mỗi câu hỏi có đáp án đúng, bốn lựa chọn khác nhau, không có cặp 3-3', () => {
  const questions = wordToneQuestions(words, 10)
  expect(questions).toHaveLength(10)
  for (const { word, options } of questions) {
    const keys = options.map((tones) => tones.join())
    expect(new Set(keys).size).toBe(4)
    expect(keys).toContain(word.tones.join())
    expect(keys).not.toContain('3,3')
  }
})

test('chọn sai thì biết sai ở âm nào', () => {
  expect(toneMixesOf([1, 4], [1, 4])).toEqual([])
  expect(toneMixesOf([2, 4], [3, 4])).toEqual([[2, 3]])
  expect(toneMixesOf([1, 2], [4, 3])).toEqual([[1, 4], [2, 3]])
})
