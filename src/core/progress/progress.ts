import { z } from 'zod'
import type { Lesson, Stage } from '../content/schema'

export const LESSON_PARTS = ['hoc', 'thanh', 'nghe', 'noi', 'hoi-thoai'] as const
export const lessonPartSchema = z.enum(LESSON_PARTS)
export type LessonPart = z.infer<typeof lessonPartSchema>

export const lessonProgressSchema = z
  .object({ lessonId: z.string().min(1), done: z.array(lessonPartSchema) })
  .strict()
export type LessonProgress = Readonly<z.infer<typeof lessonProgressSchema>>

type LessonShape = Pick<Lesson, 'id' | 'hasToneDrill'>

export function partsOf(lesson: LessonShape): LessonPart[] {
  return LESSON_PARTS.filter((part) => part !== 'thanh' || lesson.hasToneDrill)
}

export function doneParts(progress: readonly LessonProgress[], lessonId: string): readonly LessonPart[] {
  return progress.find((item) => item.lessonId === lessonId)?.done ?? []
}

export function isLessonDone(lesson: LessonShape, progress: readonly LessonProgress[]): boolean {
  const done = doneParts(progress, lesson.id)
  return partsOf(lesson).every((part) => done.includes(part))
}

export function withPartDone(current: LessonProgress | undefined, lessonId: string, part: LessonPart): LessonProgress {
  const done = current?.done ?? []
  return { lessonId, done: done.includes(part) ? done : [...done, part] }
}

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

/** Ngày theo giờ địa phương, dạng YYYY-MM-DD. */
export function dayKey(date: Date): string {
  const pad = (value: number) => String(value).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

function previousDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() - 1, 12)
}

/** Số ngày học liền nhau. Hôm nay chưa học thì chuỗi tính tới hôm qua vẫn được giữ. */
export function currentStreak(days: readonly string[], now: Date): number {
  const studied = new Set(days)
  const start = studied.has(dayKey(now)) ? now : previousDay(now)
  const count = (date: Date, total: number): number =>
    studied.has(dayKey(date)) ? count(previousDay(date), total + 1) : total
  return count(start, 0)
}
