import type { Sandhi } from '../content/schema'
import { shuffle, type Random } from './quiz'

/** so: số trơn. gia: số tiền. gia-lon: số tiền ba chữ số. gio: giờ. */
export const NUMBER_KINDS = ['so', 'gia', 'gia-lon', 'gio'] as const
export type NumberKind = (typeof NUMBER_KINDS)[number]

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

export const NUMBER_ROUND = 10
const TIME_OPTIONS = 4

const DIGITS = ['', '一', '二', '三', '四', '五', '六', '七', '八', '九'] as const
const DIGIT_PINYIN = ['', 'yī', 'èr', 'sān', 'sì', 'wǔ', 'liù', 'qī', 'bā', 'jiǔ'] as const
/** Thanh 3 đứng trước 百 và 点, vốn cũng là thanh 3, thì đọc thành thanh 2. */
const RISING: Readonly<Record<string, string>> = { wǔ: 'wú', jiǔ: 'jiú', liǎng: 'liáng' }

/** Một từ: các âm tiết viết liền. */
type Word = { hanzi: string; syllables: readonly { text: string; spoken?: string; rule?: Sandhi['rule'] }[] }

function wordsBelow100(value: number): Word {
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
function countWord(value: number, unitTone: 3 | 4): Word {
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

const joinWords = (...words: readonly Word[]): Word => ({
  hanzi: words.map((word) => word.hanzi).join(''),
  syllables: words.flatMap((word) => word.syllables),
})
const word = (hanzi: string, ...pinyin: readonly string[]): Word => ({ hanzi, syllables: pinyin.map((text) => ({ text })) })

/** Số tròn trăm hoặc từ 1 tới 99. */
function numberWord(value: number): Word {
  return value < 100 ? wordsBelow100(value) : joinWords(countWord(value / 100, 3), word('百', 'bǎi'))
}

/** Âm tiết bắt đầu bằng nguyên âm phải có dấu ' phía trước khi viết liền. */
const spell = ({ syllables }: Word) =>
  syllables.map(({ text }, index) => (index > 0 && text === 'èr' ? `'${text}` : text)).join('')

function build(answer: string, meaning: string, words: readonly Word[]): SpokenNumber {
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

export function sayNumber(value: number): SpokenNumber {
  return build(String(value), String(value), [numberWord(value)])
}

export function sayPrice(value: number): SpokenNumber {
  const count = value < 100 ? countWord(value, 4) : numberWord(value)
  return build(String(value), `${value} tệ`, [count, word('块', 'kuài')])
}

/**
 * Giá ba chữ số, như 128 hay 205 tệ. Không có số 1 ở hàng chục và số lẻ 01, vì người bản xứ đọc 一 ở đó không giống nhau.
 */
export const BIG_PRICES = Array.from({ length: 900 }, (_, index) => index + 100).filter((value) => {
  const rest = value % 100
  return rest > 1 && Math.floor(rest / 10) !== 1
})

export function sayBigPrice(value: number): SpokenNumber {
  const rest = value % 100
  // 百 cũng là thanh 3, đứng trước 五 và 九 thì đọc thành thanh 2.
  const isRising = rest >= 10 && [5, 9].includes(Math.floor(rest / 10))
  const hundred: Word = { hanzi: '百', syllables: [isRising ? { text: 'bǎi', spoken: 'bái', rule: '3-3' } : { text: 'bǎi' }] }
  const tail = rest < 10 ? [word('零', 'líng'), wordsBelow100(rest)] : [wordsBelow100(rest)]
  return build(String(value), `${value} tệ`, [joinWords(countWord(Math.floor(value / 100), 3), hundred), ...tail, word('块', 'kuài')])
}

export const TIME_MINUTES = [0, 5, 10, 15, 20, 30, 45] as const
export type TimeMinute = (typeof TIME_MINUTES)[number]
const MINUTE_WORDS: Readonly<Record<TimeMinute, readonly Word[]>> = {
  0: [],
  5: [word('零', 'líng'), word('五', 'wǔ'), word('分', 'fēn')],
  10: [word('十', 'shí'), word('分', 'fēn')],
  15: [{ hanzi: '一刻', syllables: [{ text: 'yī', spoken: 'yí', rule: 'yi-4' }, { text: 'kè' }] }],
  20: [wordsBelow100(20), word('分', 'fēn')],
  30: [word('半', 'bàn')],
  45: [wordsBelow100(45), word('分', 'fēn')],
}

export function sayTime(hour: number, minute: TimeMinute): SpokenNumber {
  const label = `${hour}:${String(minute).padStart(2, '0')}`
  const spokenMinute = minute === 0 ? '' : minute === 30 ? ' rưỡi' : ` ${minute} phút`
  return build(label, `${hour} giờ${spokenMinute}`, [countWord(hour, 3), word('点', 'diǎn'), ...MINUTE_WORDS[minute]])
}

const range = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, index) => from + index)
const HUNDREDS = range(1, 9).map((value) => value * 100)

/** Trộn số nhỏ, số lớn và số tròn trăm để lượt nào cũng có câu dễ lẫn câu khó. */
function pickValues(random: Random): number[] {
  const pick = (values: readonly number[], count: number) => shuffle(values, random).slice(0, count)
  return [...pick(range(1, 10), 2), ...pick(range(11, 19), 2), ...pick(range(20, 99), 4), ...pick(HUNDREDS, 2)]
}

/** Vài số có 零 ở giữa, còn lại là số bất kỳ. */
function pickBigPrices(random: Random): number[] {
  const hasZero = (value: number) => value % 100 < 10
  const pick = (values: readonly number[], count: number) => shuffle(values, random).slice(0, count)
  const chosen = [...pick(BIG_PRICES.filter(hasZero), 3), ...pick(BIG_PRICES.filter((value) => !hasZero(value)), NUMBER_ROUND - 3)]
  return shuffle(chosen, random)
}

function pickTimes(random: Random): SpokenNumber[] {
  const hours = shuffle(range(1, 12), random).slice(0, NUMBER_ROUND)
  const times = hours.map((hour, index) => sayTime(hour, TIME_MINUTES[index % TIME_MINUTES.length]))
  return shuffle(times, random)
}

export type NumberQuestion = { target: SpokenNumber; /** Rỗng nghĩa là người học tự gõ số. */ options: readonly SpokenNumber[] }

/** Đáp án nhiễu của giờ: lệch một giờ, hoặc cùng giờ nhưng khác phút. */
function timeOptions(target: SpokenNumber, random: Random): SpokenNumber[] {
  const [hour, minute] = target.answer.split(':').map(Number) as [number, TimeMinute]
  const near = [(hour % 12) + 1, ((hour + 10) % 12) + 1].map((other) => sayTime(other, minute))
  const sameHour = shuffle(TIME_MINUTES.filter((other) => other !== minute), random).map((other) => sayTime(hour, other))
  return shuffle([target, shuffle(near, random)[0], ...sameHour.slice(0, TIME_OPTIONS - 2)], random)
}

export function numberQuestions(kind: NumberKind, random: Random = Math.random): NumberQuestion[] {
  if (kind === 'gio') return pickTimes(random).map((target) => ({ target, options: timeOptions(target, random) }))
  if (kind === 'gia-lon') return pickBigPrices(random).map((value) => ({ target: sayBigPrice(value), options: [] }))
  const say = kind === 'so' ? sayNumber : sayPrice
  return shuffle(pickValues(random), random).map((value) => ({ target: say(value), options: [] }))
}
