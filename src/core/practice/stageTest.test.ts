import { expect, test } from 'vitest'
import { lessons, stages } from '../content/loadContent'
import { passMark, stageQuestions } from './stageTest'

const lessonsOf = (index: number) => lessons.filter(({ id }) => stages[index].lessons.some((item) => item.id === id))

test('mỗi phần có đủ câu, bốc đều các tập, xen kẽ nghe và nói', () => {
  stages.forEach((stage, index) => {
    const own = lessonsOf(index)
    const questions = stageQuestions(own)
    const targets = questions.map(({ target }) => target.id)
    expect(new Set(targets).size, stage.id).toBe(targets.length)
    expect(targets.length).toBeGreaterThanOrEqual(10)
    const counts = own.map(({ phrases }) => phrases.filter(({ id }) => targets.includes(id)).length)
    expect(Math.max(...counts) - Math.min(...counts)).toBeLessThanOrEqual(1)
    expect(questions.filter(({ kind }) => kind === 'nghe').length).toBe(Math.ceil(targets.length / 2))
  })
})

test('mỗi câu có bốn lựa chọn khác nghĩa, trong đó có câu đúng', () => {
  stageQuestions(lessonsOf(0)).forEach(({ target, options }) => {
    expect(options).toContain(target)
    expect(new Set(options.map(({ meaning }) => meaning)).size).toBe(4)
  })
})

test('đạt từ tám phần mười', () => {
  expect(passMark(12)).toBe(10)
  expect(passMark(10)).toBe(8)
})
