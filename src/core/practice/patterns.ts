import type { Pattern, PatternWord, Sandhi } from '../content/schema'
import { splitPinyin } from '../content/pinyin'
import { freshFirst, shuffle, type Random } from './quiz'

export const PATTERN_ROUND = 8

/** Câu ghép từ khung nên chưa có mp3, luôn đọc bằng giọng máy. */
/** Câu app tự ghép không có file thu âm, luôn đọc bằng giọng máy. */
export const NO_AUDIO = { normal: null, slow: null } as const

export type BuiltSentence = {
  hanzi: string
  pinyin: string
  sandhi: readonly Sandhi[]
  meaning: string
  audio: typeof NO_AUDIO
}
export type PatternQuestion = {
  id: string
  pattern: Pattern
  phraseId: string
  word: BuiltSentence
  sentence: BuiltSentence
  /** Câu cùng khung với một từ khác, để làm mẫu khi câu gốc không cùng khung. */
  example: BuiltSentence
}

const capitalize = (text: string) => text.charAt(0).toLocaleUpperCase('vi') + text.slice(1)
const syllableCount = (pinyin: string) => (pinyin === '' ? 0 : (splitPinyin(pinyin)?.length ?? 0))
/** Dấu câu dính liền từ đứng trước, còn chữ thì cách ra. */
const joinPinyin = (left: string, right: string) => (left === '' || right === '' || /^[.?!,]/.test(right) ? left + right : `${left} ${right}`)

/** Câu này có đúng khung không, tức chỉ khác ở chỗ trống. */
export function fitsPattern({ before, after }: Pattern, hanzi: string): boolean {
  return hanzi.length > before.hanzi.length + after.hanzi.length && hanzi.startsWith(before.hanzi) && hanzi.endsWith(after.hanzi)
}

/** Đặt một từ vào chỗ trống của khung câu. */
export function buildSentence({ before, after, meaning }: Pick<Pattern, 'before' | 'after' | 'meaning'>, word: PatternWord): BuiltSentence {
  const offset = syllableCount(before.pinyin) + syllableCount(word.pinyin)
  return {
    hanzi: before.hanzi + word.hanzi + after.hanzi,
    pinyin: capitalize(joinPinyin(joinPinyin(before.pinyin, word.pinyin), after.pinyin)),
    sandhi: [...before.sandhi, ...after.sandhi.map((item) => ({ ...item, index: item.index + offset }))],
    meaning: capitalize(meaning.replace('{}', word.meaning)),
    audio: NO_AUDIO,
  }
}

/** Lần gần nhất nói câu đó trơn hay vấp. Không có trong bảng là chưa nói lần nào. */
export type SaidSentences = Readonly<Record<string, 'tron' | 'vap'>>

/** Mỗi lượt chỉ dành chừng này chỗ cho câu còn vấp, để lượt nào cũng có câu mới. */
const MAX_STUMBLED = PATTERN_ROUND / 2

/** Mọi câu ghép được từ các khung đã mở, chia theo khung. */
export function openGroups(patterns: readonly Pattern[], learnedIds: ReadonlySet<string>): PatternQuestion[][] {
  return patterns.filter((pattern) => learnedIds.has(pattern.phrase)).map((pattern) =>
    pattern.words.map((word, at) => ({
      id: `${pattern.id}-${word.hanzi}`,
      pattern,
      phraseId: pattern.phrase,
      word: { ...word, sandhi: [], audio: NO_AUDIO },
      sentence: buildSentence(pattern, word),
      example: buildSentence(pattern, pattern.words[at === 0 ? 1 : 0]),
    })),
  )
}

/** Còn bao nhiêu câu chưa thử nói lần nào. */
export function countUnsaid(patterns: readonly Pattern[], learnedIds: ReadonlySet<string>, said: SaidSentences): number {
  return openGroups(patterns, learnedIds).flat().filter(({ id }) => said[id] === undefined).length
}

/** Ghi lại kết quả của một lượt. */
export function withRoundSaid(said: SaidSentences, asked: readonly PatternQuestion[], stumbled: readonly PatternQuestion[]): SaidSentences {
  const stumbledIds = new Set(stumbled.map(({ id }) => id))
  return { ...said, ...Object.fromEntries(asked.map((item) => [item.id, stumbledIds.has(item.id) ? 'vap' : 'tron'] as const)) }
}

type RoundOptions = {
  said?: SaidSentences
  /** Các câu của lượt vừa chơi, để bấm chơi tiếp thì gặp câu khác. */
  previous?: readonly PatternQuestion[]
  random?: Random
}

/**
 * Chọn câu cho một lượt: vài câu còn vấp, rồi câu chưa thử, rồi mới tới câu đã nói trơn.
 * Đi vòng qua các khung để không hỏi liền một kiểu.
 */
export function patternQuestions(
  patterns: readonly Pattern[],
  learnedIds: ReadonlySet<string>,
  { said = {}, previous = [], random = Math.random }: RoundOptions = {},
): PatternQuestion[] {
  const wasAsked = ({ id }: PatternQuestion) => previous.some((item) => item.id === id)
  const groups = shuffle(openGroups(patterns, learnedIds), random).map((group) =>
    freshFirst(group, ({ id }) => said[id] !== undefined, random),
  )
  const longest = Math.max(0, ...groups.map((group) => group.length))
  const rotated = Array.from({ length: longest }, (_, turn) => groups.flatMap((group) => group.slice(turn, turn + 1))).flat()
  const stumbled = rotated.filter((item) => said[item.id] === 'vap' && !wasAsked(item)).slice(0, MAX_STUMBLED)
  const rankOf = (item: PatternQuestion) => (wasAsked(item) ? 2 : said[item.id] === undefined ? 0 : 1)
  const rest = rotated.filter((item) => !stumbled.includes(item)).toSorted((a, b) => rankOf(a) - rankOf(b))
  return shuffle([...stumbled, ...rest.slice(0, PATTERN_ROUND - stumbled.length)], random)
}
