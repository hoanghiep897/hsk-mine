import type { Phrase } from '../content/schema'
import type { ReviewCard } from '../srs/scheduler'
import { shuffle } from './quiz'

/** Số câu xáo chung với nhau. */
export const WEAK_GROUP = 20

/**
 * Câu nhớ yếu nghe trước, vì ít ai nghe hết cả danh sách. Xáo trong từng nhóm nhỏ để người học không đoán được câu sau.
 */
export function weakFirst(phrases: readonly Phrase[], cards: readonly ReviewCard[], groupSize = WEAK_GROUP): Phrase[] {
  const strength = cards.reduce<ReadonlyMap<string, number>>(
    (known, { phraseId, stability }) => new Map([...known, [phraseId, Math.min(stability, known.get(phraseId) ?? Infinity)]]),
    new Map(),
  )
  const strengthOf = ({ id }: Phrase) => strength.get(id) ?? 0
  const sorted = phrases.toSorted((a, b) => strengthOf(a) - strengthOf(b))
  const groupCount = Math.ceil(sorted.length / groupSize)
  return Array.from({ length: groupCount }, (_, at) => shuffle(sorted.slice(at * groupSize, (at + 1) * groupSize))).flat()
}
