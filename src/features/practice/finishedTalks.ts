import { findEpisode, findLesson, lessons, messages, overheard } from '../../core/content/loadContent'
import { overheardId } from '../../core/practice/overheard'
import type { Talk, TalkLine } from '../../core/practice/talks'
import { isLessonDone, type LessonProgress } from '../../core/progress/progress'
import type { CharacterId } from '../../ui/Character'
import { minhAt } from '../../ui/Scene'

export type NonstopLine = TalkLine<CharacterId>

/**
 * Các đoạn đã nghe trọn một lần: hội thoại của tập đã xong, và đoạn Nghe lén đã trả lời.
 * Đoạn chưa nghe thì không đưa vào, kẻo lộ đáp án của Nghe lén.
 */
export function finishedTalks(progress: readonly LessonProgress[], heard: readonly string[]): Talk<CharacterId>[] {
  const dialogues = lessons.filter((lesson) => isLessonDone(lesson, progress)).map(({ id, order, dialogue }): Talk<CharacterId> => {
    const { title, place, partner } = findEpisode(id)
    return { id, order, title, lines: dialogue.lines.map((line) => ({ ...line, speaker: line.role === dialogue.learnerRole ? minhAt(place) : partner })) }
  })
  const clips = [...overheard, ...messages].filter((item) => heard.includes(overheardId(item))).map((item): Talk<CharacterId> => ({
    id: `nghe-len/${overheardId(item)}`,
    order: findLesson(item.lesson)?.order ?? 0,
    title: item.title,
    lines: item.lines.map((line) => ({ ...line, speaker: item.speakers.find(({ id }) => id === line.speaker)?.character ?? 'khach' })),
  }))
  return [...dialogues, ...clips]
}
