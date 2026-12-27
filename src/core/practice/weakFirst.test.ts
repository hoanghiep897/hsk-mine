import { expect, test } from 'vitest'
import { lessons } from '../content/loadContent'
import { createCards, type ReviewCard } from '../srs/scheduler'
import { WEAK_GROUP, weakFirst } from './weakFirst'

const phrases = lessons.flatMap((lesson) => lesson.phrases).slice(0, WEAK_GROUP * 2)
const now = new Date('2026-01-05T08:00:00Z')
/** Câu đứng trước trong bài thì nhớ chắc hơn. */
const cards: readonly ReviewCard[] = createCards(phrases.map(({ id }) => id), now).map((card) => ({
  ...card,
  stability: 100 - phrases.findIndex(({ id }) => id === card.phraseId),
}))
const ids = (items: readonly { id: string }[]) => items.map(({ id }) => id).toSorted()

test('nhóm câu nhớ yếu nhất đứng trước, không mất câu nào', () => {
  const ordered = weakFirst(phrases, cards)
  expect(ids(ordered.slice(0, WEAK_GROUP))).toEqual(ids(phrases.slice(WEAK_GROUP)))
  expect(ids(ordered)).toEqual(ids(phrases))
})

test('trong một nhóm thì xáo thứ tự, để không thuộc theo thứ tự', () => {
  const orders = new Set(Array.from({ length: 10 }, () => weakFirst(phrases, cards).map(({ id }) => id).join()))
  expect(orders.size).toBeGreaterThan(1)
})

test('một câu có hai thẻ thì tính theo thẻ yếu hơn, câu chưa có thẻ coi như yếu nhất', () => {
  const [strong, uneven, fresh] = phrases
  const two = createCards([strong.id, uneven.id], now).map((card) => ({ ...card, stability: card.phraseId === uneven.id && card.direction === 'noi' ? 1 : 50 }))
  expect(weakFirst([strong, uneven, fresh], two, 1)).toEqual([fresh, uneven, strong])
})
