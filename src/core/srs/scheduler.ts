import { createEmptyCard, fsrs, Rating, type Card, type Grade } from 'ts-fsrs'
import { z } from 'zod'

export const directionSchema = z.enum(['nghe', 'noi'])
/** nghe: nghe câu rồi nhớ nghĩa. noi: thấy nghĩa tiếng Việt rồi nói tiếng Trung. */
export type Direction = z.infer<typeof directionSchema>

export const reviewCardSchema = z
  .object({
    id: z.string().min(1),
    phraseId: z.string().min(1),
    direction: directionSchema,
    due: z.iso.datetime(),
    stability: z.number().nonnegative(),
    difficulty: z.number().nonnegative(),
    scheduledDays: z.number().nonnegative(),
    learningSteps: z.number().int().nonnegative(),
    reps: z.number().int().nonnegative(),
    lapses: z.number().int().nonnegative(),
    state: z.number().int().min(0).max(3),
    lastReview: z.iso.datetime().nullable(),
  })
  .strict()

/** Dạng lưu trữ của thẻ: ngày là chuỗi ISO để sao lưu được ra JSON. */
export type ReviewCard = Readonly<z.infer<typeof reviewCardSchema>>

export type Answer = 'quen' | 'kho' | 'nho' | 'de'
export const ANSWERS: readonly Answer[] = ['quen', 'kho', 'nho', 'de']

const GRADES: Readonly<Record<Answer, Grade>> = {
  quen: Rating.Again,
  kho: Rating.Hard,
  nho: Rating.Good,
  de: Rating.Easy,
}
const DIRECTIONS: readonly Direction[] = ['nghe', 'noi']
const DAY_MS = 86_400_000
const MINUTE_MS = 60_000
/** Thẻ tới hạn lại trong khoảng này thì hỏi lại ngay trong lượt ôn. */
const SAME_SESSION_MS = 20 * MINUTE_MS

const scheduler = fsrs({ enable_fuzz: false })

function toFsrs(card: ReviewCard): Card {
  const lastReview = card.lastReview ? new Date(card.lastReview) : undefined
  return {
    due: new Date(card.due),
    stability: card.stability,
    difficulty: card.difficulty,
    elapsed_days: 0,
    scheduled_days: card.scheduledDays,
    learning_steps: card.learningSteps,
    reps: card.reps,
    lapses: card.lapses,
    state: card.state,
    last_review: lastReview,
  }
}

function fromFsrs(base: Pick<ReviewCard, 'id' | 'phraseId' | 'direction'>, card: Card): ReviewCard {
  return {
    id: base.id,
    phraseId: base.phraseId,
    direction: base.direction,
    due: card.due.toISOString(),
    stability: card.stability,
    difficulty: card.difficulty,
    scheduledDays: card.scheduled_days,
    learningSteps: card.learning_steps,
    reps: card.reps,
    lapses: card.lapses,
    state: card.state,
    lastReview: card.last_review?.toISOString() ?? null,
  }
}

/** Vừa luyện xong thì chưa cần ôn ngay: hẹn sang sáng hôm sau. */
export function nextMorning(now: Date): Date {
  return new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 4)
}

export function createCards(phraseIds: readonly string[], now: Date): ReviewCard[] {
  return phraseIds.flatMap((phraseId) =>
    DIRECTIONS.map((direction) =>
      fromFsrs({ id: `${phraseId}:${direction}`, phraseId, direction }, createEmptyCard(now)),
    ),
  )
}

export function answerCard(card: ReviewCard, answer: Answer, now: Date): ReviewCard {
  return fromFsrs(card, scheduler.next(toFsrs(card), now, GRADES[answer]).card)
}

/** Khoảng cách tới lần ôn sau cho từng nút, để ghi lên nút. */
export function previewIntervals(card: ReviewCard, now: Date): Record<Answer, string> {
  const label = (answer: Answer) =>
    formatInterval(new Date(answerCard(card, answer, now).due).getTime() - now.getTime())
  return { quen: label('quen'), kho: label('kho'), nho: label('nho'), de: label('de') }
}

export function formatInterval(milliseconds: number): string {
  if (milliseconds < DAY_MS) return `${Math.max(1, Math.round(milliseconds / MINUTE_MS))} phút`
  const days = Math.round(milliseconds / DAY_MS)
  if (days < 30) return `${days} ngày`
  if (days < 365) return `${Math.round(days / 30)} tháng`
  return `${(days / 365).toFixed(1).replace('.', ',')} năm`
}

/** Thẻ tới hạn: hạn cũ trước; cùng hạn thì ôn nghe trước, nói sau. */
export function dueCards(cards: readonly ReviewCard[], now: Date): ReviewCard[] {
  const nowIso = now.toISOString()
  return cards
    .filter((card) => card.due <= nowIso)
    .toSorted((a, b) => a.due.localeCompare(b.due) || a.direction.localeCompare(b.direction))
}

/** Mỗi lượt ôn ngắn vừa đủ làm một hơi, còn nhiều thẻ thì chia thành nhiều lượt. */
export const REVIEW_ROUND = 20
/** Thẻ nói đứng sau thẻ nghe của cùng câu vài thẻ, để không lộ đáp án ngay trước đó. */
const LISTENING_LEAD = 3

/** Một lượt ôn: xen kẽ thẻ nghe và thẻ nói, thẻ tới hạn lâu nhất trước. */
export function reviewRound(cards: readonly ReviewCard[], now: Date): ReviewCard[] {
  const due = dueCards(cards, now)
  const listening = due.filter((card) => card.direction === 'nghe')
  const speaking = due.filter((card) => card.direction === 'noi')
  const later = listening.slice(LISTENING_LEAD)
  const mixed = Array.from({ length: Math.max(later.length, speaking.length) }, (_, index) => [speaking[index], later[index]])
  return [...listening.slice(0, LISTENING_LEAD), ...mixed.flat().filter(Boolean)].slice(0, REVIEW_ROUND)
}

/** Câu từng nhớ rồi lại quên khi ôn, quên nhiều nhất đứng trước. */
export function forgottenPhraseIds(cards: readonly ReviewCard[]): string[] {
  const lapses = cards.reduce<ReadonlyMap<string, number>>(
    (counts, card) => (card.lapses === 0 ? counts : new Map([...counts, [card.phraseId, (counts.get(card.phraseId) ?? 0) + card.lapses]])),
    new Map(),
  )
  return [...lapses].toSorted(([, a], [, b]) => b - a).map(([phraseId]) => phraseId)
}

export function shouldRepeatInSession(card: ReviewCard, now: Date): boolean {
  return new Date(card.due).getTime() - now.getTime() <= SAME_SESSION_MS
}
