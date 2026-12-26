import { lessons } from '../../core/content/loadContent'
import type { Phrase } from '../../core/content/schema'
import { forgottenPhraseIds, type ReviewCard } from '../../core/srs/scheduler'

export const TOTAL_PHRASES = lessons.reduce((total, lesson) => total + lesson.phrases.length, 0)

/** Các câu đã học, theo thứ tự trong lộ trình. */
export function learnedPhrases(cards: readonly ReviewCard[]): Phrase[] {
  const ids = new Set(cards.map((card) => card.phraseId))
  return lessons.flatMap((lesson) => lesson.phrases).filter((phrase) => ids.has(phrase.id))
}

/** Các câu hay quên, câu quên nhiều nhất đứng trước. */
export function forgottenPhrases(cards: readonly ReviewCard[]): Phrase[] {
  const phrases = lessons.flatMap((lesson) => lesson.phrases)
  return forgottenPhraseIds(cards).flatMap((id) => phrases.find((phrase) => phrase.id === id) ?? [])
}
