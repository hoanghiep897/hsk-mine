import { expect, test } from 'vitest'
import { lessons, missions, overheard } from '../content/loadContent'
import type { Mission } from '../content/schema'
import { validateMissions } from '../content/validateMissions'
import { findLine, foundEnds, indexLines, isExplored, isMissionOpen, neededEpisode, stepsToEnd } from './missions'

const index = indexLines(lessons, overheard)
const learnedUpTo = (order: number) =>
  new Set(lessons.filter((lesson) => lesson.order <= order).flatMap((lesson) => lesson.phrases.map(({ id }) => id)))

const step = (id: string, ...to: string[]) => ({ id, note: 'x', them: null, choices: to.map((target, at) => ({ want: `${at}`, say: `c${at}`, to: target })) })
const end = (id: string) => ({ id, them: null, title: id, text: id, isGood: true })
const mission = (steps: Mission['steps'], ends: Mission['ends']): Mission => ({
  id: 'thu', title: 't', goal: 'g', place: 'tau', partner: 'khach', name: 'n', steps, ends,
})

test('mọi nhiệm vụ đều đi tới được mọi kết cục', () => {
  expect(validateMissions(missions, [...index.keys()])).toEqual([])
})

test('nhiệm vụ chỉ mở khi đã học hết các tập có câu trong đó', () => {
  missions.forEach((item) => {
    const needed = neededEpisode(item, index)
    expect(isMissionOpen(item, index, lessons, learnedUpTo(needed)), item.id).toBe(true)
    expect(isMissionOpen(item, index, lessons, learnedUpTo(needed - 1)), item.id).toBe(false)
  })
})

test('nhiệm vụ xếp theo thứ tự tập, và có sớm từ tập 2', () => {
  const orders = missions.map((item) => neededEpisode(item, index))
  expect(orders).toEqual(orders.toSorted((a, b) => a - b))
  expect(orders[0]).toBe(2)
})

test('đếm số lượt tới kết cục gần nhất, kể cả khi có đường vòng', () => {
  const loop = mission([step('a', 'a', 'b'), step('b', 'a', 'c'), step('c', 'het')], [end('het')])
  expect(stepsToEnd(loop, 'a')).toBe(3)
  expect(stepsToEnd(loop, 'het')).toBe(0)
})

test('bộ kiểm tra bắt được đường cụt, lượt bỏ rơi và câu không tồn tại', () => {
  const broken = mission([step('a', 'b', 'mat'), step('b', 'b'), step('le', 'het')], [end('het')])
  const messages = validateMissions([broken, broken], ['c0']).map((issue) => issue.message)
  expect(messages).toEqual(expect.arrayContaining([
    'câu "c1" không tồn tại',
    '"mat" không phải lượt hay kết cục nào',
    'không có đường nào tới "le"',
    'từ "b" không ra được kết cục',
    'mã bị trùng',
  ]))
})

test('hướng nào đã gặp hết kết cục thì được đánh dấu', () => {
  const item = mission([step('a', 'b', 'xa'), step('b', 'a', 'gan')], [end('gan'), end('xa')])
  expect(isExplored(item, 'xa', ['thu/xa'])).toBe(true)
  // Từ b vẫn vòng về a rồi tới được kết cục chưa gặp.
  expect(isExplored(item, 'b', ['thu/gan'])).toBe(false)
  expect(isExplored(item, 'b', ['thu/gan', 'thu/xa'])).toBe(true)
})

test('chỉ đếm kết cục của đúng nhiệm vụ đó', () => {
  const item = mission([step('a', 'het', 'khac'), step('b', 'het')], [end('het'), end('khac')])
  expect(foundEnds(item, ['thu/het', 'khac/khac']).map(({ id }) => id)).toEqual(['het'])
  expect(() => findLine(index, 'khong-co')).toThrow('không tồn tại')
})

test('không ai gọi Minh là "chị"', () => {
  const heard = missions.flatMap(({ steps, ends }) => [...steps.map(({ them }) => them), ...ends.map(({ them }) => them)]).flatMap((ids) => ids ?? [])
  const wrong = heard.map((id) => findLine(index, id).meaning).filter((meaning) => /(?<!anh\/)chị(?!\p{L})|^.*! Bà ở/iu.test(meaning))
  expect(wrong).toEqual([])
})
