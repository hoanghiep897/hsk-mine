import type { Phrase, Situation } from '../content/schema'
import { shuffle, type Random } from './quiz'

export const SITUATION_ROUND = 8
/** Ít hơn mức này thì chơi vài giây đã hết. */
export const MIN_SITUATIONS = 4
const OPTION_COUNT = 3

export type SituationQuestion = { text: string; target: Phrase; options: readonly Phrase[] }

/** Chỉ hỏi những câu đã học. Câu nào nói ra cũng hợp lý thì không đưa vào làm đáp án nhiễu. */
export function situationQuestions(
  situations: readonly Situation[],
  learned: readonly Phrase[],
  random: Random = Math.random,
): SituationQuestion[] {
  const questions = situations.flatMap(({ phrase, text, alsoFits }): SituationQuestion[] => {
    const target = learned.find((item) => item.id === phrase)
    if (!target) return []
    const others = learned.filter((item) => item !== target && !alsoFits.includes(item.id))
    const wrong = shuffle(others, random).slice(0, OPTION_COUNT - 1)
    if (wrong.length < OPTION_COUNT - 1) return []
    return [{ text, target, options: shuffle([target, ...wrong], random) }]
  })
  return shuffle(questions, random).slice(0, SITUATION_ROUND)
}
