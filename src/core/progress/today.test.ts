import { expect, test } from 'vitest'
import { dailyPlan, doneToday, playedToday, withTaskDone } from './today'

const now = new Date(2026, 0, 5, 9)
const tomorrow = new Date(2026, 0, 6, 9)
const base = { log: null, now, dueCount: 3, canPlay: true }

test('việc đã xong chỉ tính trong ngày, làm lại không bị ghi hai lần', () => {
  const log = withTaskDone(withTaskDone(withTaskDone(null, 'chang', now), 'on', now), 'chang', now)
  expect(log).toEqual({ day: '2026-01-05', done: ['chang', 'on'] })
  expect(doneToday(log, tomorrow)).toEqual([])
  expect(withTaskDone(log, 'choi', tomorrow)).toEqual({ day: '2026-01-06', done: ['choi'] })
})

test('chỉ đưa ra việc làm được', () => {
  expect(dailyPlan(base).map((item) => item.task)).toEqual(['chang', 'on', 'choi'])
  expect(dailyPlan({ ...base, dueCount: 0, canPlay: false }).map((item) => item.task)).toEqual(['chang'])
})

test('việc đã xong vẫn hiện dù không còn thẻ tới hạn', () => {
  const plan = dailyPlan({ ...base, dueCount: 0, log: withTaskDone(null, 'on', now) })
  expect(plan).toContainEqual({ task: 'on', isDone: true })
})

test('nhớ các trò đã chơi trong ngày, sang ngày mới thì quên', () => {
  const log = withTaskDone(withTaskDone(withTaskDone(null, 'choi', now, '/nghe-len'), 'choi', now, '/nghe-len'), 'on', now)
  expect(playedToday(log, now)).toEqual(['/nghe-len'])
  expect(playedToday(log, tomorrow)).toEqual([])
  expect(playedToday(null, now)).toEqual([])
  expect(withTaskDone(log, 'choi', tomorrow, '/ghep-cau').played).toEqual(['/ghep-cau'])
})
