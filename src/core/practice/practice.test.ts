import { describe, expect, test } from 'vitest'
import { compareHeard } from '../speech/compare'
import { buildQuestions, buildSetQuestions, shuffle } from './quiz'

test('shuffle giữ đủ phần tử và không sửa mảng gốc', () => {
  const items = Object.freeze([1, 2, 3, 4, 5])
  expect(shuffle(items).toSorted()).toEqual([1, 2, 3, 4, 5])
})

test('mỗi câu hỏi có đáp án đúng và không trùng lựa chọn', () => {
  const questions = buildQuestions(['a', 'b', 'c', 'd', 'e'], 4)
  expect(questions.map((q) => q.target).toSorted()).toEqual(['a', 'b', 'c', 'd', 'e'])
  questions.forEach((q) => {
    expect(q.options).toContain(q.target)
    expect(new Set(q.options).size).toBe(4)
  })
})

test('buildSetQuestions giữ thứ tự đáp án trong bộ và giới hạn số câu', () => {
  const sets = [{ sounds: ['1', '2'] }, { sounds: ['3', '4'] }]
  const questions = buildSetQuestions(sets, 3)
  expect(questions).toHaveLength(3)
  questions.forEach((q) => expect(sets.map((set) => set.sounds)).toContain(q.options))
})

describe('compareHeard', () => {
  test('bỏ qua dấu câu', () => {
    expect(compareHeard('我很好，你呢？', ['我很好你呢'])).toMatchObject({ isExact: true })
  })
  test('chọn phương án đúng dù không đứng đầu', () => {
    expect(compareHeard('你好！', ['尼豪', '你好'])).toMatchObject({ isExact: true, heard: '你好' })
  })
  test('chỉ ra chữ máy không nghe thấy', () => {
    const result = compareHeard('我是越南人', ['我是南人'])
    expect(result.isExact).toBe(false)
    expect(result.chars.filter((item) => !item.isHeard).map((item) => item.char)).toEqual(['越'])
  })
  test('nói thừa chữ thì không tính là đúng câu', () => {
    expect(compareHeard('你好', ['你好吗']).isExact).toBe(false)
  })
  test.each([
    ['二十五块。', '25块'], ['一共一百块。', '一共100块'], ['现在三点半。', '现在3:30'], ['我们八点见。', '我们8:00见'],
    ['已经完成了百分之八十。', '已经完成了80%'], ['两瓶水', '2瓶水'], ['一百零五块', '105块'], ['一千块', '1000块'],
  ])('hiểu số viết bằng chữ số: %s', (target, heard) => {
    expect(compareHeard(target, [heard]).isExact).toBe(true)
  })
  test('không nghe được gì', () => {
    expect(compareHeard('你好', [])).toMatchObject({ isExact: false, heard: '' })
  })
})
