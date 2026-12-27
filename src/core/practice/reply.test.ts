import { expect, test } from 'vitest'
import { lessons, replies } from '../content/loadContent'
import type { Utterance } from '../content/schema'
import { replyOptions } from './reply'

const soundOf = ({ pinyin }: { pinyin: string }) => pinyin.toLowerCase().replace(/[^\p{L}\p{M}]/gu, '')
const TRIES = 30

test('lượt nào cũng có 3 câu khác nghĩa và khác cách đọc, cả khi đổi vai', () => {
  const isGood = (options: readonly Utterance[], line: Utterance) =>
    options.includes(line) && new Set(options.map(({ meaning }) => meaning)).size === 3 && new Set(options.map(soundOf)).size === 3
  const broken = lessons.flatMap((lesson) =>
    lesson.dialogue.lines.filter((line) => Array.from({ length: TRIES }, () => replyOptions(lesson, line)).some((options) => !isGood(options, line))),
  )
  expect(broken.map(({ id }) => id)).toEqual([])
})

test('không có hai câu nào trong các bài đọc y như nhau', () => {
  const sounds = lessons.flatMap(({ phrases }) => phrases).map(soundOf)
  expect(sounds.filter((sound, index) => sounds.indexOf(sound) !== index)).toEqual([])
})

test('Đáp ngay: câu sai không đọc giống câu đúng', () => {
  const lines = new Map(lessons.flatMap((lesson) => [...lesson.phrases, ...lesson.dialogue.lines]).map((line) => [line.id, line]))
  for (const { reply, wrong } of replies) {
    const options = [reply, ...wrong].map((id) => soundOf(lines.get(id)!))
    expect(new Set(options).size, reply).toBe(options.length)
  }
})
