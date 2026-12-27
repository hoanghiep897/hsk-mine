import { expect, test } from 'vitest'
import { lessons, messages } from '../../core/content/loadContent'
import type { LessonProgress } from '../../core/progress/progress'
import { finishedTalks } from './finishedTalks'

const [lesson] = lessons
const done: LessonProgress = { lessonId: lesson.id, done: ['chang-1', 'chang-2', 'chang-3', 'hoi-thoai'] }
const diary = messages.find(({ kind }) => kind === 'nhat-ky')!

test('chỉ có hội thoại của tập đã xong và đoạn Nghe lén đã nghe', () => {
  expect(finishedTalks([], [])).toEqual([])
  expect(finishedTalks([done], []).map(({ id }) => id)).toEqual([lesson.id])
  expect(finishedTalks([done], [diary.id!, 'khong-co']).map(({ title }) => title)).toContain(diary.title)
  expect(finishedTalks([done], [diary.id!, 'khong-co'])).toHaveLength(2)
})

test('mỗi câu có đúng người nói', () => {
  const [dialogue, clip] = finishedTalks([done], [diary.id!])
  expect(new Set(dialogue.lines.map(({ speaker }) => speaker)).size).toBe(2)
  expect(clip.lines.every(({ speaker }) => speaker === 'minh')).toBe(true)
  expect(clip.order).toBe(lessons.find(({ id }) => id === diary.lesson)!.order)
})
