import type { Lesson, Overheard, Phrase } from '../content/schema'
import { shuffle, type Random } from './quiz'

export type OverheardQuestion = { text: string; answer: string; options: readonly string[]; line: Overheard['lines'][number] }

/** Mã để nhớ đoạn nào đã nghe. */
export const overheardId = (item: Overheard): string => item.id ?? item.lesson

/** Đoạn nào chỉ mở khi đã học hết câu của bài đó, để người mới không nghe toàn từ lạ. */
export function isOverheardOpen(item: Overheard, lessons: readonly Lesson[], learned: readonly Phrase[]): boolean {
  const phrases = lessons.find((lesson) => lesson.id === item.lesson)?.phrases ?? []
  return phrases.length > 0 && phrases.every((phrase) => learned.includes(phrase))
}

export function overheardQuestions({ questions, lines }: Overheard, random: Random = Math.random): OverheardQuestion[] {
  return questions.map(({ text, answer, wrong, line }) => {
    const source = lines.find(({ id }) => id === line)
    if (!source) throw new Error(`Câu hỏi "${text}" trỏ tới câu "${line}" không có trong đoạn`)
    return { text, answer, options: shuffle([answer, ...wrong], random), line: source }
  })
}
