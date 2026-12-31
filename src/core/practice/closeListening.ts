import { splitPinyin, stripTone } from '../content/pinyin'
import type { Pattern } from '../content/schema'
import { openGroups, type PatternQuestion } from './patterns'
import { freshFirst, shuffle, type Random } from './quiz'

export const CLOSE_ROUND = 8
const OPTION_COUNT = 3
/** Ít khung hơn thì cả lượt chỉ quanh quẩn một kiểu câu. */
const MIN_PATTERNS = 3
/** Bốc trong vài từ gần âm nhất, để gặp lại câu cũ thì đáp án nhiễu vẫn đổi. */
const NEAREST_COUNT = 4

/** Nghe một câu, chọn đúng từ nằm ở chỗ trống. Các đáp án là câu cùng khung, chỉ khác một từ. */
export type CloseQuestion = { prompt: string; target: PatternQuestion; options: readonly PatternQuestion[] }

const INITIAL = /^(?:zh|ch|sh|[bpmfdtnlgkhjqxrzcsyw])?/
const POINTS = { sameSyllable: 4, sameTone: 1, sameFinal: 2, sameInitial: 1, sameLength: 2 } as const

function syllableLikeness(a: string, b: string): number {
  const [first, second] = [stripTone(a), stripTone(b)]
  const tone = a.toLowerCase() === first === (b.toLowerCase() === second) ? POINTS.sameTone : 0
  if (first === second) return POINTS.sameSyllable + tone
  const [firstInitial, secondInitial] = [first, second].map((text) => INITIAL.exec(text)?.[0] ?? '')
  const isSameFinal = first.slice(firstInitial.length) === second.slice(secondInitial.length)
  return (isSameFinal ? POINTS.sameFinal : 0) + (firstInitial === secondInitial ? POINTS.sameInitial : 0)
}

/** Hai từ nghe giống nhau tới đâu, so từng âm tiết. Số lớn hơn là giống hơn. */
export function soundLikeness(a: string, b: string): number {
  const first = splitPinyin(a) ?? []
  const second = splitPinyin(b) ?? []
  const shared = first.reduce((sum, { text }, index) => sum + (second[index] ? syllableLikeness(text, second[index].text) : 0), 0)
  return shared + (first.length === second.length ? POINTS.sameLength : 0)
}

function optionsFor(target: PatternQuestion, group: readonly PatternQuestion[], random: Random): PatternQuestion[] {
  // Bỏ từ đồng âm hoặc trùng nghĩa: có chúng thì câu hỏi có hai đáp án đúng.
  const others = [target, ...group.filter((item) => item !== target)]
    .filter((item, index, all) => all.findIndex(({ word }) => word.pinyin === item.word.pinyin || word.meaning === item.word.meaning) === index)
    .slice(1)
  const nearest = shuffle(others, random)
    .toSorted((a, b) => soundLikeness(b.word.pinyin, target.word.pinyin) - soundLikeness(a.word.pinyin, target.word.pinyin))
    .slice(0, NEAREST_COUNT)
  return shuffle([target, ...shuffle(nearest, random).slice(0, OPTION_COUNT - 1)], random)
}

/** Nghĩa của khung, chừa trống từ cần nghe. */
const promptOf = ({ meaning }: Pattern): string => {
  const text = meaning.replace('{}', '…').replace(/…\.$/, '…')
  return text.charAt(0).toLocaleUpperCase('vi') + text.slice(1)
}

export function isCloseListeningOpen(patterns: readonly Pattern[], learnedIds: ReadonlySet<string>): boolean {
  return openGroups(patterns, learnedIds).length >= MIN_PATTERNS
}

type RoundOptions = {
  /** Các câu của lượt vừa chơi, để chơi tiếp thì gặp câu khác. */
  previous?: readonly CloseQuestion[]
  random?: Random
}

/** Đi vòng qua các khung đã mở, mỗi khung một từ, hết vòng mới quay lại khung cũ. */
export function closeQuestions(
  patterns: readonly Pattern[],
  learnedIds: ReadonlySet<string>,
  { previous = [], random = Math.random }: RoundOptions = {},
): CloseQuestion[] {
  const asked = new Set(previous.map(({ target }) => target.id))
  const groups = shuffle(openGroups(patterns, learnedIds), random).map((group) => freshFirst(group, ({ id }) => asked.has(id), random))
  const longest = Math.max(0, ...groups.map((group) => group.length))
  return Array.from({ length: longest }, (_, turn) => groups.flatMap((group) => group.slice(turn, turn + 1).map((target) => ({ target, group }))))
    .flat()
    .toSorted((a, b) => Number(asked.has(a.target.id)) - Number(asked.has(b.target.id)))
    .slice(0, CLOSE_ROUND)
    .map(({ target, group }) => ({ prompt: promptOf(target.pattern), target, options: optionsFor(target, group, random) }))
}
