import { z } from 'zod'
import { dayKey } from './studyDay'

/** Ba việc trong ngày: học một chặng (hết truyện thì đóng vai lại một tập cũ), ôn thẻ, chơi một trò luyện tập. */
const DAILY_TASKS = ['chang', 'on', 'choi'] as const
export type DailyTask = (typeof DAILY_TASKS)[number]

export const dailyLogSchema = z
  .object({
    day: z.iso.date(),
    done: z.array(z.enum(DAILY_TASKS)),
    /** Đường dẫn các trò đã chơi trong ngày, để không mời chơi lại đúng trò đó. */
    played: z.array(z.string()).optional(),
  })
  .strict()
export type DailyLog = Readonly<z.infer<typeof dailyLogSchema>>

/** Các việc đã xong hôm nay. Sang ngày mới thì bắt đầu lại từ đầu. */
export function doneToday(log: DailyLog | null, now: Date): readonly DailyTask[] {
  return log?.day === dayKey(now) ? log.done : []
}

/** Các trò đã chơi hôm nay. */
export function playedToday(log: DailyLog | null, now: Date): readonly string[] {
  return log?.day === dayKey(now) ? (log.played ?? []) : []
}

export function withTaskDone(log: DailyLog | null, task: DailyTask, now: Date, game?: string): DailyLog {
  const played = [...new Set([...playedToday(log, now), ...(game ? [game] : [])])]
  return { day: dayKey(now), done: [...new Set([...doneToday(log, now), task])], ...(played.length > 0 && { played }) }
}

/** Quá ba lượt ôn mà chưa đụng tới thì coi là thẻ đang dồn lại. */
const BACKLOG_CARDS = 60
export const hasBacklog = (dueCount: number): boolean => dueCount > BACKLOG_CARDS

/** Thẻ đang dồn thì ôn trước rồi mới học câu mới, nếu không thì càng học càng dồn. */
const orderedTasks = (dueCount: number): readonly DailyTask[] => (hasBacklog(dueCount) ? ['on', 'chang', 'choi'] : DAILY_TASKS)

type PlanInput = { log: DailyLog | null; now: Date; dueCount: number; canPlay: boolean }

/** Chỉ đưa ra việc làm được: không có thẻ tới hạn thì thôi ôn. */
export function dailyPlan({ log, now, dueCount, canPlay }: PlanInput): { task: DailyTask; isDone: boolean }[] {
  const done = doneToday(log, now)
  const isPossible: Readonly<Record<DailyTask, boolean>> = { chang: true, on: dueCount > 0, choi: canPlay }
  return orderedTasks(dueCount).map((task) => ({ task, isDone: done.includes(task) })).filter(
    ({ task, isDone }) => isDone || isPossible[task],
  )
}
