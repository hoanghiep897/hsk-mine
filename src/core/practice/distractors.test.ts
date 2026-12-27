import { expect, test } from 'vitest'
import { lessons } from '../content/loadContent'
import { listeningQuestions, pickDistractors, spokenLength } from './distractors'

const phrases = lessons.flatMap((lesson) => lesson.phrases)
const find = (id: string) => phrases.find((phrase) => phrase.id === id)!

test('đủ số câu nhiễu, không trùng nghĩa với câu đúng hay với nhau', () => {
  for (const target of phrases) {
    const meanings = pickDistractors(target, phrases, 3).map(({ meaning }) => meaning)
    expect(new Set([target.meaning, ...meanings]).size).toBe(4)
  }
})

test('có ít nhất một câu nghe gần giống câu đúng', () => {
  const target = find('l03-bao-nhieu-tien')
  for (let round = 0; round < 20; round++) {
    const isNear = pickDistractors(target, phrases, 2).some(({ hanzi }) => [...'多少钱'].some((char) => hanzi.includes(char)))
    expect(isNear).toBe(true)
  }
})

test('độ dài không làm lộ đáp án', () => {
  const gaps = phrases.flatMap((target) =>
    pickDistractors(target, phrases, 3).map((item) => Math.abs(spokenLength(item) - spokenLength(target))),
  )
  expect(gaps.reduce((sum, gap) => sum + gap, 0) / gaps.length).toBeLessThan(1.5)
})

test('kho câu ít thì trả về những gì có', () => {
  expect(pickDistractors(phrases[0], phrases.slice(0, 2), 3)).toEqual([phrases[1]])
  expect(pickDistractors(phrases[0], [phrases[0]], 3)).toEqual([])
})

test('bài luyện nghe hỏi đủ mọi câu, câu nào cũng có đáp án đúng và không trùng lựa chọn', () => {
  const questions = listeningQuestions(lessons[0].phrases, 4)
  expect(questions).toHaveLength(lessons[0].phrases.length)
  for (const { target, options } of questions) {
    expect(options).toContain(target)
    expect(new Set(options).size).toBe(4)
  }
})
