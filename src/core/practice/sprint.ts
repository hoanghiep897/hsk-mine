import type { Phrase } from '../content/schema'
import { pickDistractors } from './distractors'
import { shuffle, type Question, type Random } from './quiz'

export const SPRINT_SECONDS = 60
const OPTION_COUNT = 3
/** Ít câu hơn mức này thì đoán mò cũng trúng, chơi không vui. */
export const MIN_SPRINT_PHRASES = 6

/** Câu tiếp theo của thử thách. Hỏi hết các câu một lượt rồi mới lặp, và không bao giờ lặp ngay câu vừa hỏi. */
export function sprintQuestion(
  phrases: readonly Phrase[],
  /** Các câu đã hỏi, mới nhất ở cuối. */
  asked: readonly Phrase[],
  random: Random = Math.random,
): Question<Phrase> {
  const inThisPass = asked.slice(asked.length - (asked.length % phrases.length))
  const target = shuffle(phrases.filter((phrase) => !inThisPass.includes(phrase) && phrase !== asked.at(-1)), random)[0]
  return { target, options: shuffle([target, ...pickDistractors(target, phrases, OPTION_COUNT - 1, random)], random) }
}
