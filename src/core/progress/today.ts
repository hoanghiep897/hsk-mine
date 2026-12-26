import { z } from 'zod'
import { dayKey } from './progress'

/** Ba việc trong ngày: học một chặng, ôn thẻ, chơi một trò luyện tập. */
export const DAILY_TASKS = ['chang', 'on', 'choi'] as const
export type DailyTask = (typeof DAILY_TASKS)[number]

export const dailyLogSchema = z.object({ day: z.iso.date(), done: z.array(z.enum(DAILY_TASKS)) }).strict()
export type DailyLog = Readonly<z.infer<typeof dailyLogSchema>>

/** Các việc đã xong hôm nay. Sang ngày mới thì bắt đầu lại từ đầu. */
export function doneToday(log: DailyLog | null, now: Date): readonly DailyTask[] {
  return log?.day === dayKey(now) ? log.done : []
}

export function withTaskDone(log: DailyLog | null, task: DailyTask, now: Date): DailyLog {
  return { day: dayKey(now), done: [...new Set([...doneToday(log, now), task])] }
}

type PlanInput = { log: DailyLog | null; now: Date; hasStoryLeft: boolean; dueCount: number; canPlay: boolean }

/** Chỉ đưa ra việc làm được: hết truyện thì thôi học chặng, không có thẻ tới hạn thì thôi ôn. */
export function dailyPlan({ log, now, hasStoryLeft, dueCount, canPlay }: PlanInput): { task: DailyTask; isDone: boolean }[] {
  const done = doneToday(log, now)
  const isPossible: Readonly<Record<DailyTask, boolean>> = { chang: hasStoryLeft, on: dueCount > 0, choi: canPlay }
  return DAILY_TASKS.map((task) => ({ task, isDone: done.includes(task) })).filter(
    ({ task, isDone }) => isDone || isPossible[task],
  )
}
