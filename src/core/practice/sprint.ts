import type { Phrase } from '../content/schema'
import { shuffle, type Question, type Random } from './quiz'

export const SPRINT_SECONDS = 60
const OPTION_COUNT = 3
/** Ít câu hơn mức này thì đoán mò cũng trúng, chơi không vui. */
export const MIN_SPRINT_PHRASES = 6

/** Câu tiếp theo của thử thách, không lặp lại câu vừa hỏi. */
export function sprintQuestion(
  phrases: readonly Phrase[],
  previous: Phrase | null,
  random: Random = Math.random,
): Question<Phrase> {
  const target = shuffle(phrases.filter((phrase) => phrase !== previous), random)[0]
  const others = phrases.filter((phrase) => phrase.meaning !== target.meaning)
  return { target, options: shuffle([target, ...shuffle(others, random).slice(0, OPTION_COUNT - 1)], random) }
}
