import type { Phrase } from '../content/schema'
import { shuffle, type Question, type Random } from './quiz'

/** Chọn trong vài câu giống nhất, để mỗi lần gặp lại không phải cùng một bộ đáp án. */
const NEAREST_COUNT = 4
/** Số câu dài ngắn tương đương được đem ra bốc, tính theo số chỗ còn trống. */
const LENGTH_CHOICES = 4

const characters = ({ hanzi }: Phrase): string[] => hanzi.match(/\p{Script=Han}/gu) ?? []
/** Số chữ đọc lên, không tính dấu câu. */
export const spokenLength = (phrase: Phrase): number => characters(phrase).length

/** Tỉ lệ chữ chung của hai câu, từ 0 tới 1. */
function likeness(a: Phrase, b: Phrase): number {
  const first = new Set(characters(a))
  const second = new Set(characters(b))
  return (2 * [...first].filter((char) => second.has(char)).length) / Math.max(1, first.size + second.size)
}

/**
 * Đáp án nhiễu cho câu hỏi nghe. Một nửa là câu có chữ giống câu đúng, còn lại là câu dài ngắn tương đương, để phải
 * nghe ra nghĩa chứ không đoán được theo độ dài.
 */
export function pickDistractors(target: Phrase, pool: readonly Phrase[], count: number, random: Random = Math.random): Phrase[] {
  const others = pool.filter(
    (item, index) => item.meaning !== target.meaning && pool.findIndex(({ meaning }) => meaning === item.meaning) === index,
  )
  const lengthGap = (item: Phrase) => Math.abs(spokenLength(item) - spokenLength(target))
  const nearest = others
    .filter((item) => likeness(item, target) > 0)
    .toSorted((a, b) => likeness(b, target) - likeness(a, target) || lengthGap(a) - lengthGap(b))
    .slice(0, NEAREST_COUNT)
  const similar = shuffle(nearest, random).slice(0, Math.ceil(count / 2))
  const missing = count - similar.length
  const sameLength = shuffle(others.filter((item) => !similar.includes(item)), random)
    .toSorted((a, b) => lengthGap(a) - lengthGap(b))
    .slice(0, missing * LENGTH_CHOICES)
  return [...similar, ...shuffle(sameLength, random).slice(0, missing)]
}

/** Mỗi câu thành một câu hỏi nghe, đáp án nhiễu lấy từ cùng danh sách. */
export function listeningQuestions(phrases: readonly Phrase[], optionCount: number, random: Random = Math.random): Question<Phrase>[] {
  return shuffle(phrases, random).map((target) => ({
    target,
    options: shuffle([target, ...pickDistractors(target, phrases, optionCount - 1, random)], random),
  }))
}
