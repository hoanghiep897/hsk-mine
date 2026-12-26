import type { Lesson, Overheard, Phrase } from '../content/schema'
import { shuffle, type Random } from './quiz'

export type OverheardQuestion = { text: string; answer: string; options: readonly string[] }

/** Đoạn nào chỉ mở khi đã học hết câu của bài đó, để người mới không nghe toàn từ lạ. */
export function isOverheardOpen(item: Overheard, lessons: readonly Lesson[], learned: readonly Phrase[]): boolean {
  const phrases = lessons.find((lesson) => lesson.id === item.lesson)?.phrases ?? []
  return phrases.length > 0 && phrases.every((phrase) => learned.includes(phrase))
}

export function overheardQuestions(item: Overheard, random: Random = Math.random): OverheardQuestion[] {
  return item.questions.map(({ text, answer, wrong }) => ({ text, answer, options: shuffle([answer, ...wrong], random) }))
}
