import type { Lesson, Phrase, Situation } from '../content/schema'
import { freshFirst, shuffle, type Random } from './quiz'

export const SITUATION_ROUND = 8
/** Ít hơn mức này thì chơi vài giây đã hết. */
export const MIN_SITUATIONS = 4
const OPTION_COUNT = 3

export type SituationQuestion = { text: string; target: Phrase; options: readonly Phrase[] }

/**
 * Chỉ hỏi những câu đã học. Câu nào nói ra cũng hợp lý thì không đưa vào làm đáp án nhiễu. Một đáp án nhiễu lấy ngay
 * trong tập của câu đúng, vì câu lạc hẳn chủ đề thì nhìn là loại được.
 */
export function situationQuestions(
  situations: readonly Situation[],
  lessons: readonly Lesson[],
  learned: readonly Phrase[],
  /** Các câu của lượt vừa chơi. */
  previous: readonly SituationQuestion[] = [],
  random: Random = Math.random,
): SituationQuestion[] {
  const questions = situations.flatMap(({ phrase, text, alsoFits }): SituationQuestion[] => {
    const target = learned.find((item) => item.id === phrase)
    if (!target) return []
    const others = learned.filter((item) => item !== target && !alsoFits.includes(item.id))
    const episode = lessons.find(({ phrases }) => phrases.includes(target))?.phrases ?? []
    const nearby = shuffle(others.filter((item) => episode.includes(item)), random).slice(0, 1)
    const elsewhere = shuffle(others.filter((item) => !nearby.includes(item)), random)
    const wrong = [...nearby, ...elsewhere].slice(0, OPTION_COUNT - 1)
    if (wrong.length < OPTION_COUNT - 1) return []
    return [{ text, target, options: shuffle([target, ...wrong], random) }]
  })
  return freshFirst(questions, ({ text }) => previous.some((item) => item.text === text), random).slice(0, SITUATION_ROUND)
}
