import type { Tone } from '../content/pinyin'

/** Một lần nghe nhầm: thanh đúng và thanh đã chọn. */
export type TonePair = readonly [heard: Tone, chosen: Tone]

/** Cách phân biệt từng cặp thanh, nói theo tai người Việt. Khóa là hai thanh, số nhỏ trước. */
const TONE_HINTS: Readonly<Record<string, string>> = {
  '1-2': 'Thanh 1 cao và đều từ đầu tới cuối. Thanh 2 bắt đầu thấp hơn rồi đi lên.',
  '1-3': 'Thanh 1 cao suốt. Thanh 3 xuống thật thấp.',
  '1-4': 'Cả hai đều bắt đầu cao. Thanh 1 giữ nguyên, thanh 4 rơi xuống ngay và ngắn.',
  '2-3': 'Thanh 2 đi lên ngay. Thanh 3 xuống thấp trước, cuối âm mới hơi nhấc lên.',
  '2-4': 'Thanh 2 đi lên như hỏi lại “Hả?”. Thanh 4 rơi xuống như ra lệnh.',
  '3-4': 'Thanh 3 trầm và dài. Thanh 4 bắt đầu cao, rơi nhanh và ngắn.',
}
/** Nhầm một lần có thể do lỡ tay. */
const MIN_MIX_COUNT = 2

const sorted = (pair: TonePair) => pair.toSorted((a, b) => a - b)
const keyOf = (pair: TonePair) => sorted(pair).join('-')

/** Lời chỉ cách phân biệt hai thanh vừa nhầm. */
export const toneHint = (pair: TonePair): string | undefined => TONE_HINTS[keyOf(pair)]

export type ToneMix = { tones: readonly Tone[]; count: number; hint: string }

/** Cặp thanh hay nhầm nhất trong lượt vừa rồi, null nếu không cặp nào nhầm từ hai lần. */
export function worstToneMix(pairs: readonly TonePair[]): ToneMix | null {
  const mixes = pairs.flatMap((pair): ToneMix[] => {
    const hint = toneHint(pair)
    return hint ? [{ tones: sorted(pair), hint, count: pairs.filter((other) => keyOf(other) === keyOf(pair)).length }] : []
  })
  const [worst] = mixes.toSorted((a, b) => b.count - a.count)
  return worst && worst.count >= MIN_MIX_COUNT ? worst : null
}
