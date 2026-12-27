import { describe, expect, test } from 'vitest'
import {
  isReviewEnough, needsSecondRound,
  answerCard, cardsToReviewSoon, ANSWERS, createCards, createKnownCards, dueCards, forgottenPhraseIds, formatInterval, nextReviewAt, previewIntervals, reviewCardSchema, shouldRepeatInSession, type ReviewCard,
} from './scheduler'

const NOW = new Date('2026-01-10T08:00:00.000Z')
const DAY = 86_400_000
const addMs = (date: Date, ms: number) => new Date(date.getTime() + ms)
const gapDays = (due: string, from: Date) => (new Date(due).getTime() - from.getTime()) / DAY
const newCard = () => createCards(['p1'], NOW)[0]

/** Trả lời "nhớ" đúng hạn n lần. */
function reviewOnTime(times: number) {
  return Array.from({ length: times }).reduce<{ card: ReturnType<typeof newCard>; at: Date; gaps: number[] }>(
    ({ card, at, gaps }) => {
      const next = answerCard(card, 'nho', at)
      return { card: next, at: new Date(next.due), gaps: [...gaps, gapDays(next.due, at)] }
    },
    { card: newCard(), at: NOW, gaps: [] },
  )
}

test('mỗi câu tạo hai thẻ nghe và nói, tới hạn ngay', () => {
  const cards = createCards(['p1', 'p2'], NOW)
  expect(cards.map((card) => card.id)).toEqual(['p1:nghe', 'p1:noi', 'p2:nghe', 'p2:noi'])
  expect(dueCards(cards, NOW)).toHaveLength(4)
})

describe('answerCard', () => {
  test('không sửa thẻ cũ và lưu được qua JSON', () => {
    const card = Object.freeze(newCard())
    const next = answerCard(card, 'nho', NOW)
    expect(card.reps).toBe(0)
    expect(next.reps).toBe(1)
    expect(reviewCardSchema.parse(JSON.parse(JSON.stringify(next)))).toEqual(next)
  })

  test('nhớ đúng hạn thì khoảng cách giãn dần', () => {
    const { gaps } = reviewOnTime(6)
    const dayGaps = gaps.filter((gap) => gap >= 1)
    expect(dayGaps.length).toBeGreaterThan(3)
    dayGaps.slice(1).forEach((gap, index) => expect(gap).toBeGreaterThan(dayGaps[index]))
  })

  test('quên thẻ đã thuộc thì hỏi lại sớm, tăng số lần quên và giảm độ bền', () => {
    const { card, at } = reviewOnTime(5)
    const forgotten = answerCard(card, 'quen', at)
    expect(forgotten.lapses).toBe(card.lapses + 1)
    expect(forgotten.stability).toBeLessThan(card.stability)
    expect(gapDays(forgotten.due, at)).toBeLessThan(1)
    expect(shouldRepeatInSession(forgotten, at)).toBe(true)
  })

  test('câu trả lời tốt hơn không bao giờ cho hạn sớm hơn', () => {
    const { card, at } = reviewOnTime(4)
    const dues = ANSWERS.map((answer) => answerCard(card, answer, at).due)
    expect(dues).toEqual(dues.toSorted())
  })

  test('ôn trễ hạn vẫn ra hạn trong tương lai', () => {
    const { card, at } = reviewOnTime(3)
    const late = addMs(at, 60 * DAY)
    expect(new Date(answerCard(card, 'nho', late).due).getTime()).toBeGreaterThan(late.getTime())
  })
})

test('dueCards bỏ thẻ chưa tới hạn, xếp hạn cũ trước và nghe trước nói', () => {
  const [nghe, noi] = createCards(['p1'], NOW)
  const older = createCards(['p0'], addMs(NOW, -DAY))[1]
  const future = createCards(['p9'], addMs(NOW, DAY))[0]
  expect(dueCards([noi, future, nghe, older], NOW).map((card) => card.id)).toEqual(['p0:noi', 'p1:nghe', 'p1:noi'])
})

test('previewIntervals khớp với hạn thật', () => {
  const card = newCard()
  const due = new Date(answerCard(card, 'de', NOW).due).getTime() - NOW.getTime()
  expect(previewIntervals(card, NOW).de).toBe(formatInterval(due))
})

test.each([[1000, '1 phút'], [600_000, '10 phút'], [3 * DAY, '3 ngày'], [60 * DAY, '2 tháng'], [547 * DAY, '1,5 năm']])(
  'formatInterval(%i) = %s',
  (ms, text) => expect(formatInterval(ms)).toBe(text),
)

test('câu hay quên: cộng lượt quên của cả thẻ nghe lẫn thẻ nói, quên nhiều đứng trước', () => {
  const lapses = [1, 0, 2, 1, 0, 0]
  const cards = createCards(['p1', 'p2', 'p3'], NOW).map((card, index) => ({ ...card, lapses: lapses[index] }))
  expect(forgottenPhraseIds(cards)).toEqual(['p2', 'p1'])
})

describe('hẹn theo ngày, không theo giờ', () => {
  const at = (day: number, hour: number) => new Date(2026, 0, day, hour)
  /** Học 20 giờ ngày 1, ôn 20 giờ ngày 2. */
  const reviewed = answerCard(answerCard(createCards(['p1'], at(1, 20))[0], 'nho', at(1, 20)), 'nho', at(2, 20))

  test('hẹn vào tối thì sáng hôm đó đã ôn được, nhưng hôm trước thì chưa', () => {
    const due = 2 + reviewed.scheduledDays
    expect(reviewed.scheduledDays).toBeGreaterThan(1)
    expect(dueCards([reviewed], at(due - 1, 23))).toEqual([])
    expect(dueCards([reviewed], at(due, 6))).toEqual([reviewed])
    expect(nextReviewAt([reviewed])).toEqual(at(due, 4))
  })

  test('thẻ hẹn vài phút thì vẫn phải đợi đủ phút', () => {
    const soon = answerCard(newCard(), 'quen', NOW)
    expect(dueCards([soon], NOW)).toEqual([])
    expect(nextReviewAt([soon])?.toISOString()).toBe(soon.due)
  })

  test('chưa có thẻ thì không có lần ôn kế tiếp', () => expect(nextReviewAt([])).toBeUndefined())

  test('ôn lúc nửa đêm được tính như ôn trước nửa đêm', () => {
    const first = answerCard(createCards(['p1'], at(1, 20))[0], 'nho', at(1, 20))
    const late = answerCard(first, 'nho', new Date(2026, 0, 3, 0, 30))
    expect(late.scheduledDays).toBe(answerCard(first, 'nho', at(2, 23)).scheduledDays)
    expect(nextReviewAt([late])).toEqual(at(2 + late.scheduledDays, 4))
  })

  test('ôn lúc 6 giờ sáng hôm sau được tính là đã qua một ngày, như ôn buổi tối', () => {
    const first = answerCard(createCards(['p1'], at(1, 20))[0], 'nho', at(1, 20))
    expect(answerCard(first, 'nho', at(2, 6)).scheduledDays).toBe(answerCard(first, 'nho', at(2, 20)).scheduledDays)
  })
})

test('câu vừa sai khi chơi được dời về sáng mai, giữ nguyên độ nhớ', () => {
  const now = new Date(2026, 0, 10, 20)
  const cards = createCards(['sai', 'dung'], now).map((card) => ({ ...answerCard(card, 'de', now), due: new Date(2026, 1, 20).toISOString() }))
  const sooner = cardsToReviewSoon(cards, ['sai', 'khong-co-the'], 'noi', now)
  expect(sooner).toEqual([{ ...cards.find(({ id }) => id === 'sai:noi'), due: new Date(2026, 0, 11, 4).toISOString() }])
  // Thẻ đã tới hạn hoặc sắp tới hạn thì không bị đẩy lùi.
  expect(cardsToReviewSoon(createCards(['sai'], now), ['sai'], 'noi', now)).toEqual([])
  expect(cardsToReviewSoon(sooner, ['sai'], 'noi', now)).toEqual([])
})

describe('ôn bao nhiêu là đủ trong ngày', () => {
  const now = new Date(2026, 0, 10, 20)
  const lastWeek = new Date(2026, 0, 3, 20)
  /** Thẻ đã nhớ một lần từ tuần trước, đang tới hạn. */
  const old = (count: number) =>
    createCards(Array.from({ length: count / 2 }, (_, index) => `c${index}`), lastWeek).map((card) => answerCard(card, 'nho', lastWeek))
  const review = (cards: readonly ReviewCard[], count: number) =>
    cards.map((card, index) => (index < count ? answerCard(card, 'nho', now) : card))

  test('còn ít thẻ thì một lượt là đủ', () => {
    expect(isReviewEnough(review(old(60), 20), now)).toBe(true)
  })
  test('còn hơn 40 thẻ thì cần lượt thứ hai, xong lượt đó là đủ dù còn bao nhiêu', () => {
    const cards = old(200)
    expect(needsSecondRound(cards, now)).toBe(false)
    expect(needsSecondRound(review(cards, 20), now)).toBe(true)
    expect(isReviewEnough(review(cards, 40), now)).toBe(true)
  })
  test('vừa học xong một chặng thì chưa tính là đã ôn', () => {
    const fresh = createCards(['moi-1', 'moi-2'], now).map((card) => answerCard(card, 'nho', now))
    expect(needsSecondRound([...old(100), ...fresh], now)).toBe(false)
  })
})

test('bỏ qua cả khóa một lần thì mỗi ngày cũng chỉ thêm 12 thẻ, phần sau xếp tiếp phần trước', () => {
  const now = new Date(2026, 0, 5, 9)
  const ids = Array.from({ length: 240 }, (_, index) => `cau-${index}`)
  const first = createKnownCards(ids.slice(0, 100), [], now)
  const all = [...first, ...createKnownCards(ids, first, now)]
  expect(all).toHaveLength(480)
  expect(new Set(all.map(({ id }) => id)).size).toBe(480)
  const perDay = [...Map.groupBy(all, ({ due }) => due).values()].map((day) => day.length)
  expect(Math.max(...perDay)).toBe(12)
  expect(dueCards(all, now)).toEqual([])
})
