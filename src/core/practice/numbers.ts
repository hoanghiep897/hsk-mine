import { ALL_DATES, sayDate, sayWeekday, WEEKDAYS } from './dates'
import { shuffle, type Random } from './quiz'
import { build, countWord, joinWords, word, wordsBelow100, type SpokenNumber, type Word } from './spokenNumber'

export type { SpokenNumber } from './spokenNumber'

/** so: số trơn. gia: số tiền. gia-lon: số tiền ba chữ số. gio: giờ. ngay: thứ và ngày tháng. dien-thoai: bốn số cuối. */
export const NUMBER_KINDS = ['so', 'gia', 'gia-lon', 'gio', 'ngay', 'dien-thoai'] as const
export type NumberKind = (typeof NUMBER_KINDS)[number]

export const NUMBER_ROUND = 10
const OPTIONS = 4
const WEEKDAYS_A_ROUND = 4

/** Số tròn trăm hoặc từ 1 tới 99. */
function numberWord(value: number): Word {
  return value < 100 ? wordsBelow100(value) : joinWords(countWord(value / 100, 3), word('百', 'bǎi'))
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
  return shuffle([target, shuffle(near, random)[0], ...sameHour.slice(0, OPTIONS - 2)], random)
}

/** Đáp án nhiễu của thứ: trước một ngày và sau một ngày, vì 星期三 là thứ Tư chứ không phải thứ Ba. */
function weekdayQuestion(day: number, random: Random): NumberQuestion {
  const around = [1, WEEKDAYS.length - 1, 3].map((shift) => sayWeekday((day + shift) % WEEKDAYS.length))
  const target = sayWeekday(day)
  return { target, options: shuffle([target, ...around], random) }
}

/** Đáp án nhiễu của ngày: đảo ngày với tháng, sai ngày, sai tháng. */
function dateQuestion([month, day]: readonly [number, number], random: Random): NumberQuestion {
  const target = sayDate(month, day)
  const near = [sayDate(month, (day % 28) + 1), sayDate((month % 12) + 1, day), sayDate(month, ((day + 9) % 28) + 1)]
  const swapped = day <= 12 && day !== month ? [sayDate(day, month)] : []
  return { target, options: shuffle([target, ...[...swapped, ...near].slice(0, OPTIONS - 1)], random) }
}

function pickDays(random: Random): NumberQuestion[] {
  const weekdays = shuffle(WEEKDAYS.map((_, day) => day), random).slice(0, WEEKDAYS_A_ROUND)
  const dates = shuffle(ALL_DATES, random).slice(0, NUMBER_ROUND - WEEKDAYS_A_ROUND)
  return shuffle([...weekdays.map((day) => weekdayQuestion(day, random)), ...dates.map((date) => dateQuestion(date, random))], random)
}

const PHONE_DIGITS = 4
/** 五 và 九 cùng thanh 3. Không cho đứng liền nhau, vì khi đọc từng số người ta biến điệu không giống nhau. */
const isThirdTone = (digit: number | undefined) => digit === 5 || digit === 9

export function sayPhone(digits: readonly number[]): SpokenNumber {
  const text = digits.join('')
  return build(text, text, digits.map((digit) => (digit === 1 ? word('幺', 'yāo') : digit === 0 ? word('零', 'líng') : wordsBelow100(digit))))
}

function randomPhone(random: Random): number[] {
  return Array.from({ length: PHONE_DIGITS }).reduce<number[]>((digits) => {
    const choices = range(0, 9).filter((digit) => !(isThirdTone(digits.at(-1)) && isThirdTone(digit)))
    return [...digits, choices[Math.floor(random() * choices.length)]]
  }, [])
}

function pickPhones(random: Random): NumberQuestion[] {
  const seen = new Map<string, SpokenNumber>()
  while (seen.size < NUMBER_ROUND) {
    const phone = sayPhone(randomPhone(random))
    seen.set(phone.answer, phone)
  }
  return [...seen.values()].map((target) => ({ target, options: [] }))
}

export function numberQuestions(kind: NumberKind, random: Random = Math.random): NumberQuestion[] {
  if (kind === 'gio') return pickTimes(random).map((target) => ({ target, options: timeOptions(target, random) }))
  if (kind === 'ngay') return pickDays(random)
  if (kind === 'dien-thoai') return pickPhones(random)
  if (kind === 'gia-lon') return pickBigPrices(random).map((value) => ({ target: sayBigPrice(value), options: [] }))
  const say = kind === 'so' ? sayNumber : sayPrice
  return shuffle(pickValues(random), random).map((value) => ({ target: say(value), options: [] }))
}
