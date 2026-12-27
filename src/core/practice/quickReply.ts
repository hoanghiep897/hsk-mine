import type { Lesson, Phrase, Reply, Utterance } from '../content/schema'
import { freshFirst, shuffle, type Random } from './quiz'

export const REPLY_ROUND = 8
/** Ít hơn mức này thì chơi vài giây đã hết. */
export const MIN_REPLIES = 4

export type ReplyQuestion = { prompt: Utterance; target: Utterance; options: readonly Utterance[]; lesson: Lesson }

/** Chỉ hỏi khi đã học hết các bài có mặt trong lượt đáp, vì lời thoại dùng từ của cả bài. */
export function replyQuestions(
  replies: readonly Reply[],
  lessons: readonly Lesson[],
  learned: readonly Phrase[],
  /** Các câu của lượt vừa chơi. */
  previous: readonly ReplyQuestion[] = [],
  random: Random = Math.random,
): ReplyQuestion[] {
  const known = new Set(learned.map((phrase) => phrase.id))
  const open = lessons.filter((lesson) => lesson.phrases.every((phrase) => known.has(phrase.id)))
  const lines = new Map(
    open.flatMap((lesson) => [...lesson.phrases, ...lesson.dialogue.lines].map((line) => [line.id, { line, lesson }] as const)),
  )
  const questions = replies.flatMap(({ prompt, reply, wrong }): ReplyQuestion[] => {
    const asked = lines.get(prompt)
    const target = lines.get(reply)
    const others = wrong.flatMap((id) => lines.get(id) ?? [])
    if (!asked || !target || others.length < wrong.length) return []
    const options = shuffle([target, ...others], random).map(({ line }) => line)
    return [{ prompt: asked.line, target: target.line, options, lesson: asked.lesson }]
  })
  const wasAsked = ({ prompt, target }: ReplyQuestion) => previous.some((item) => item.prompt === prompt && item.target === target)
  return freshFirst(questions, wasAsked, random).slice(0, REPLY_ROUND)
}
