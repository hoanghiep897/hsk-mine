import { z } from 'zod'
import type { Lesson, Stage } from '../content/schema'
import { dayKey, toStudyDate } from './studyDay'

export const LEG_PARTS = ['chang-1', 'chang-2', 'chang-3'] as const
export type LegPart = (typeof LEG_PARTS)[number]
/** Đường chính của mỗi tập: ba chặng rồi tới đóng vai. */
export const PATH_PARTS = [...LEG_PARTS, 'hoi-thoai'] as const
export type PathPart = (typeof PATH_PARTS)[number]
const EXTRA_PARTS = ['hoc', 'thanh', 'nghe', 'noi'] as const
export type ExtraPart = (typeof EXTRA_PARTS)[number]
/** Bản đầu của app chưa chia chặng: ai đã xong các phần này thì coi như xong ba chặng. */
const LEGACY_PARTS: readonly LessonPart[] = ['hoc', 'nghe', 'noi']

const LESSON_PARTS = [...EXTRA_PARTS, ...PATH_PARTS] as const
const lessonPartSchema = z.enum(LESSON_PARTS)
export type LessonPart = z.infer<typeof lessonPartSchema>

export const lessonProgressSchema = z
  .object({ lessonId: z.string().min(1), done: z.array(lessonPartSchema) })
  .strict()
export type LessonProgress = Readonly<z.infer<typeof lessonProgressSchema>>

type LessonShape = Pick<Lesson, 'id' | 'hasToneDrill'>

/** Các phần luyện thêm, không bắt buộc. */
export function extraParts(lesson: LessonShape): ExtraPart[] {
  return EXTRA_PARTS.filter((part) => part !== 'thanh' || lesson.hasToneDrill)
}

export function doneParts(progress: readonly LessonProgress[], lessonId: string): readonly LessonPart[] {
  const done = progress.find((item) => item.lessonId === lessonId)?.done ?? []
  return LEGACY_PARTS.every((part) => done.includes(part)) ? [...new Set([...done, ...LEG_PARTS])] : done
}

/** Phần kế tiếp trên đường chính. undefined nghĩa là đã xong tập này. */
export function nextPathPart(lessonId: string, progress: readonly LessonProgress[]): PathPart | undefined {
  const done = doneParts(progress, lessonId)
  return PATH_PARTS.find((part) => !done.includes(part))
}

export function isLessonDone(lesson: Pick<LessonShape, 'id'>, progress: readonly LessonProgress[]): boolean {
  return nextPathPart(lesson.id, progress) === undefined
}

export function withPartDone(current: LessonProgress | undefined, lessonId: string, part: LessonPart): LessonProgress {
  const done = current?.done ?? []
  return { lessonId, done: done.includes(part) ? done : [...done, part] }
}

/** Bỏ qua một tập đã biết: coi như xong cả đường chính. */
export const withPathDone = (current: LessonProgress | undefined, lessonId: string): LessonProgress => ({
  lessonId,
  done: [...new Set([...(current?.done ?? []), ...PATH_PARTS])],
})

/** Bài hôm nay là bài đầu tiên chưa xong. undefined nghĩa là đã xong hết. */
export function todayLesson<T extends LessonShape>(
  lessons: readonly T[],
  progress: readonly LessonProgress[],
): T | undefined {
  return lessons.find((lesson) => !isLessonDone(lesson, progress))
}

export function stageProgress(
  stage: Stage,
  lessons: readonly LessonShape[],
  progress: readonly LessonProgress[],
): { done: number; total: number } {
  const done = stage.lessons.filter((item) => {
    const lesson = lessons.find((candidate) => candidate.id === item.id)
    return lesson !== undefined && isLessonDone(lesson, progress)
  }).length
  return { done, total: stage.lessons.length }
}

/** Giữa trưa của ngày học liền trước, để cộng trừ ngày không vướng giờ bắt đầu ngày học. */
function previousDay(date: Date): Date {
  const start = toStudyDate(date)
  return new Date(start.getFullYear(), start.getMonth(), start.getDate() - 1, 12)
}

/** Số ngày học liền nhau. Hôm nay chưa học thì chuỗi tính tới hôm qua vẫn được giữ. */
export function currentStreak(days: readonly string[], now: Date): number {
  const studied = new Set(days)
  const start = studied.has(dayKey(now)) ? now : previousDay(now)
  const count = (date: Date, total: number): number =>
    studied.has(dayKey(date)) ? count(previousDay(date), total + 1) : total
  return count(start, 0)
}

const DAY_MS = 86_400_000

/** Số ngày kể từ buổi học gần nhất. 0 khi chưa học buổi nào. */
export function daysAway(days: readonly string[], now: Date): number {
  const last = days.toSorted().at(-1)
  return last ? Math.max(0, (Date.parse(dayKey(now)) - Date.parse(last)) / DAY_MS) : 0
}

/** Chuỗi ngày học dài nhất từ trước tới nay. */
export function longestStreak(days: readonly string[]): number {
  const studied = new Set(days)
  const noon = (day: string) => new Date(`${day}T12:00:00`)
  const lengthEndingAt = (date: Date): number => (studied.has(dayKey(date)) ? 1 + lengthEndingAt(previousDay(date)) : 0)
  return Math.max(0, ...days.map((day) => lengthEndingAt(noon(day))))
}

/** Bảy ngày của tuần này, bắt đầu từ thứ Hai. */
export function weekDays(days: readonly string[], now: Date): { isStudied: boolean; isToday: boolean }[] {
  const today = toStudyDate(now)
  const mondayOffset = (today.getDay() + 6) % 7
  return Array.from({ length: 7 }, (_, index) => {
    const key = dayKey(new Date(today.getFullYear(), today.getMonth(), today.getDate() - mondayOffset + index, 12))
    return { isStudied: days.includes(key), isToday: index === mondayOffset }
  })
}
