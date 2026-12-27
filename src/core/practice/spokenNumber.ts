import type { Sandhi } from '../content/schema'

export type SpokenNumber = {
  id: string
  /** Cách viết bằng chữ số, cũng là đáp án: "25", "3:15". */
  answer: string
  meaning: string
  hanzi: string
  pinyin: string
  sandhi: readonly Sandhi[]
  audio: { normal: null; slow: null }
}

export const DIGITS = ['', '一', '二', '三', '四', '五', '六', '七', '八', '九'] as const
const DIGIT_PINYIN = ['', 'yī', 'èr', 'sān', 'sì', 'wǔ', 'liù', 'qī', 'bā', 'jiǔ'] as const
/** Thanh 3 đứng trước 百 và 点, vốn cũng là thanh 3, thì đọc thành thanh 2. */
const RISING: Readonly<Record<string, string>> = { wǔ: 'wú', jiǔ: 'jiú', liǎng: 'liáng' }

/** Một từ: các âm tiết viết liền. */
export type Word = { hanzi: string; syllables: readonly { text: string; spoken?: string; rule?: Sandhi['rule'] }[] }

export function wordsBelow100(value: number): Word {
  const tens = Math.floor(value / 10)
  const ones = value % 10
  const syllables = [
    ...(tens > 1 ? [{ text: DIGIT_PINYIN[tens] }] : []),
    ...(tens > 0 ? [{ text: 'shí' }] : []),
    ...(ones > 0 ? [{ text: DIGIT_PINYIN[ones] }] : []),
  ]
  return { hanzi: `${tens > 1 ? DIGITS[tens] : ''}${tens > 0 ? '十' : ''}${DIGITS[ones]}`, syllables }
}

/** Số lượng đứng trước đơn vị: 2 đọc là 两; 一 và thanh 3 đổi thanh theo đơn vị. */
export function countWord(value: number, unitTone: 3 | 4): Word {
  const base = value === 2 ? { hanzi: '两', syllables: [{ text: 'liǎng' }] } : wordsBelow100(value)
  if (value > 9) return base
  const { text } = base.syllables[0]
  if (value === 1) {
    const change = unitTone === 4 ? ({ spoken: 'yí', rule: 'yi-4' } as const) : ({ spoken: 'yì', rule: 'yi-123' } as const)
    return { ...base, syllables: [{ text, ...change }] }
  }
  if (unitTone === 3 && RISING[text]) return { ...base, syllables: [{ text, spoken: RISING[text], rule: '3-3' }] }
  return base
}

export const joinWords = (...words: readonly Word[]): Word => ({
  hanzi: words.map((word) => word.hanzi).join(''),
  syllables: words.flatMap((word) => word.syllables),
})
export const word = (hanzi: string, ...pinyin: readonly string[]): Word => ({ hanzi, syllables: pinyin.map((text) => ({ text })) })

/** Âm tiết bắt đầu bằng nguyên âm phải có dấu ' phía trước khi viết liền. */
const spell = ({ syllables }: Word) =>
  syllables.map(({ text }, index) => (index > 0 && text === 'èr' ? `'${text}` : text)).join('')

export function build(answer: string, meaning: string, words: readonly Word[]): SpokenNumber {
  const text = words.map(spell).join(' ')
  return {
    id: `so-${text}`,
    answer,
    meaning,
    hanzi: words.map((item) => item.hanzi).join(''),
    pinyin: text,
    sandhi: joinWords(...words).syllables.flatMap(({ spoken, rule }, index) => (spoken && rule ? [{ index, spoken, rule }] : [])),
    audio: { normal: null, slow: null },
  }
}
