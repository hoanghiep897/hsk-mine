import { expect, test } from 'vitest'
import { dailyPlan, doneToday, withTaskDone } from './today'

const now = new Date(2026, 0, 5, 9)
const tomorrow = new Date(2026, 0, 6, 9)
const base = { log: null, now, hasStoryLeft: true, dueCount: 3, canPlay: true }

test('việc đã xong chỉ tính trong ngày, làm lại không bị ghi hai lần', () => {
  const log = withTaskDone(withTaskDone(withTaskDone(null, 'chang', now), 'on', now), 'chang', now)
  expect(log).toEqual({ day: '2026-01-05', done: ['chang', 'on'] })
  expect(doneToday(log, tomorrow)).toEqual([])
  expect(withTaskDone(log, 'choi', tomorrow)).toEqual({ day: '2026-01-06', done: ['choi'] })
})

test('chỉ đưa ra việc làm được', () => {
  expect(dailyPlan(base).map((item) => item.task)).toEqual(['chang', 'on', 'choi'])
  expect(dailyPlan({ ...base, dueCount: 0, canPlay: false }).map((item) => item.task)).toEqual(['chang'])
  expect(dailyPlan({ ...base, hasStoryLeft: false }).map((item) => item.task)).toEqual(['on', 'choi'])
})

test('việc đã xong vẫn hiện dù không còn thẻ tới hạn', () => {
  const plan = dailyPlan({ ...base, dueCount: 0, log: withTaskDone(null, 'on', now) })
  expect(plan).toContainEqual({ task: 'on', isDone: true })
})
