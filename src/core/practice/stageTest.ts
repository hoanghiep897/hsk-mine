import type { Lesson, Phrase } from '../content/schema'
import { pickDistractors } from './distractors'
import { shuffle, type Random } from './quiz'

const TEST_LENGTH = 12
const OPTION_COUNT = 4
/** Đúng từ tám phần mười là đạt. */
const PASS_SHARE = 0.8

/** nghe: nghe câu rồi chọn nghĩa. noi: thấy nghĩa, tự nói, rồi chọn câu khớp. */
export type TestQuestion = { kind: 'nghe' | 'noi'; target: Phrase; options: readonly Phrase[] }

/** Bốc đều từ mọi tập của phần, xen kẽ câu nghe và câu nói. */
export function stageQuestions(lessons: readonly Lesson[], random: Random = Math.random): TestQuestion[] {
  const piles = lessons.map(({ phrases }) => shuffle(phrases, random))
  const deepest = Math.max(0, ...piles.map((pile) => pile.length))
  const dealt = Array.from({ length: deepest }, (_, row) => piles.flatMap((pile) => pile[row] ?? [])).flat()
  const pool = lessons.flatMap(({ phrases }) => phrases)
  return shuffle(dealt.slice(0, TEST_LENGTH), random).map((target, index) => ({
    kind: index % 2 === 0 ? 'nghe' : 'noi',
    target,
    options: shuffle([target, ...pickDistractors(target, pool, OPTION_COUNT - 1, random)], random),
  }))
}

export const passMark = (total: number): number => Math.ceil(total * PASS_SHARE)
