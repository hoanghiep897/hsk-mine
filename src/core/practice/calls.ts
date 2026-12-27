import type { Call, Lesson, Phrase } from '../content/schema'
import { dayKey, dayNumber } from '../progress/studyDay'
import { areLinesTaught, type LineIndex } from './missions'

/** Các cuộc gọi mà người học đã biết hết câu. */
export function openCalls(calls: readonly Call[], index: LineIndex, lessons: readonly Lesson[], learned: readonly Phrase[]): Call[] {
  const learnedIds = new Set(learned.map(({ id }) => id))
  return calls.filter(({ turns }) => areLinesTaught(turns.flatMap(({ them, say }) => [them, say]), index, lessons, learnedIds))
}

/** Cuộc gọi kế tiếp: chưa nghe thì gọi trước. Nghe hết rồi thì xoay vòng theo ngày. */
export function nextCall(open: readonly Call[], answered: readonly string[], now: Date): Call | undefined {
  return open.find(({ id }) => !answered.includes(id)) ?? open[dayNumber(now) % Math.max(1, open.length)]
}

/** Mỗi ngày học chỉ tự gọi tới một lần. */
export const isCallWaiting = (lastCallDay: string | null, now: Date): boolean => lastCallDay !== dayKey(now)
