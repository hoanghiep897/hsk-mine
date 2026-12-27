import { expect, test } from 'vitest'
import type { Tone } from '../content/pinyin'
import { toneHint, worstToneMix } from './toneMix'

const TONES: readonly Tone[] = [1, 2, 3, 4]

test('hai thanh nào cũng có lời chỉ cách phân biệt, không phụ thuộc thứ tự', () => {
  for (const heard of TONES) {
    expect(toneHint([heard, heard])).toBeUndefined()
    for (const chosen of TONES.filter((tone) => tone !== heard)) {
      expect(toneHint([heard, chosen])).toBeTruthy()
      expect(toneHint([heard, chosen])).toBe(toneHint([chosen, heard]))
    }
  }
})

test('tìm cặp thanh hay nhầm nhất, nhầm chiều nào cũng tính chung', () => {
  expect(worstToneMix([[2, 3], [1, 4], [3, 2]])).toMatchObject({ tones: [2, 3], count: 2 })
})

test('mới nhầm một lần thì chưa kết luận', () => {
  expect(worstToneMix([[2, 3]])).toBeNull()
  expect(worstToneMix([])).toBeNull()
})
