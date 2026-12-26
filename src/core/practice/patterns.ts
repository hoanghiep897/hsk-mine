import type { Pattern, PatternWord, Sandhi } from '../content/schema'
import { splitPinyin } from '../content/pinyin'
import { shuffle, type Random } from './quiz'

export const PATTERN_ROUND = 8

/** Câu ghép từ khung nên chưa có mp3, luôn đọc bằng giọng máy. */
const NO_AUDIO = { normal: null, slow: null } as const

export type BuiltSentence = {
  hanzi: string
  pinyin: string
  sandhi: readonly Sandhi[]
  meaning: string
  audio: typeof NO_AUDIO
}
export type PatternQuestion = { id: string; phraseId: string; word: BuiltSentence; sentence: BuiltSentence }

const capitalize = (text: string) => text.charAt(0).toLocaleUpperCase('vi') + text.slice(1)
const syllableCount = (pinyin: string) => (pinyin === '' ? 0 : (splitPinyin(pinyin)?.length ?? 0))
/** Dấu câu dính liền từ đứng trước, còn chữ thì cách ra. */
const joinPinyin = (left: string, right: string) => (left === '' || /^[.?!,]/.test(right) ? left + right : `${left} ${right}`)

/** Đặt một từ vào chỗ trống của khung câu. */
export function buildSentence({ before, after, meaning }: Pattern, word: PatternWord): BuiltSentence {
  const offset = syllableCount(before.pinyin) + syllableCount(word.pinyin)
  return {
    hanzi: before.hanzi + word.hanzi + after.hanzi,
    pinyin: capitalize(joinPinyin(joinPinyin(before.pinyin, word.pinyin), after.pinyin)),
    sandhi: [...before.sandhi, ...after.sandhi.map((item) => ({ ...item, index: item.index + offset }))],
    meaning: capitalize(meaning.replace('{}', word.meaning)),
    audio: NO_AUDIO,
  }
}

/** Chọn câu cho một lượt: đi vòng qua các khung đã mở, để không hỏi liền một kiểu. */
export function patternQuestions(
  patterns: readonly Pattern[],
  learnedIds: ReadonlySet<string>,
  random: Random = Math.random,
): PatternQuestion[] {
  const groups = shuffle(patterns.filter((pattern) => learnedIds.has(pattern.phrase)), random).map((pattern) =>
    shuffle(pattern.words, random).map((word) => ({
      id: `${pattern.id}-${word.hanzi}`,
      phraseId: pattern.phrase,
      word: { ...word, sandhi: [], audio: NO_AUDIO },
      sentence: buildSentence(pattern, word),
    })),
  )
  const longest = Math.max(0, ...groups.map((group) => group.length))
  return Array.from({ length: longest }, (_, turn) => groups.flatMap((group) => group.slice(turn, turn + 1)))
    .flat()
    .slice(0, PATTERN_ROUND)
}
