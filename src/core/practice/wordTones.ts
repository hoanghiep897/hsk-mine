import { splitPinyin, toneOf, type Tone } from '../content/pinyin'
import type { Pattern, PatternWord } from '../content/schema'
import { shuffle, type Random } from './quiz'
import type { TonePair } from './toneMix'

/** Hai thanh của một từ, theo thứ tự đọc. */
export type WordTones = readonly [Tone, Tone]
export type ToneWord = PatternWord & { tones: WordTones }
export type WordToneQuestion = { word: ToneWord; options: readonly WordTones[] }

const CLEAR_TONES: readonly Tone[] = [1, 2, 3, 4]
const OPTION_COUNT = 4
/** Thanh 3 đứng trước thanh 3 đọc thành thanh 2, nên không hỏi. */
const isAskable = ([first, second]: WordTones) =>
  CLEAR_TONES.includes(first) && CLEAR_TONES.includes(second) && !(first === 3 && second === 3)
const isSame = (a: WordTones, b: WordTones) => a[0] === b[0] && a[1] === b[1]
const ALL_PAIRS: readonly WordTones[] = CLEAR_TONES.flatMap((first) => CLEAR_TONES.map((second): WordTones => [first, second])).filter(isAskable)

/** Các từ hai âm trong khung câu, dùng lại để luyện nghe thanh. */
export function twoSyllableWords(patterns: readonly Pattern[]): ToneWord[] {
  const words = patterns.flatMap(({ words: list }) => list).flatMap((word): ToneWord[] => {
    const syllables = splitPinyin(word.pinyin) ?? []
    if (syllables.length !== 2) return []
    const tones: WordTones = [toneOf(syllables[0].text), toneOf(syllables[1].text)]
    return isAskable(tones) ? [{ ...word, tones }] : []
  })
  return words.filter(({ hanzi }, index) => words.findIndex((other) => other.hanzi === hanzi) === index)
}

/** Đáp án nhiễu: ưu tiên chỉ khác một âm, để phải nghe rõ cả hai âm mới chọn được. */
function wrongPairs(answer: WordTones, random: Random): WordTones[] {
  const others = shuffle(ALL_PAIRS.filter((pair) => !isSame(pair, answer)), random)
  const isNear = ([first, second]: WordTones) => first === answer[0] || second === answer[1]
  return [...others.filter(isNear), ...others.filter((pair) => !isNear(pair))].slice(0, OPTION_COUNT - 1)
}

export function wordToneQuestions(words: readonly ToneWord[], count: number, random: Random = Math.random): WordToneQuestion[] {
  return shuffle(words, random)
    .slice(0, count)
    .map((word) => ({ word, options: shuffle([word.tones, ...wrongPairs(word.tones, random)], random) }))
}

/** Những thanh đã nghe nhầm khi chọn sai một từ. */
export const toneMixesOf = (answer: WordTones, chosen: WordTones): TonePair[] =>
  answer.flatMap((tone, index): TonePair[] => (tone === chosen[index] ? [] : [[tone, chosen[index]]]))
