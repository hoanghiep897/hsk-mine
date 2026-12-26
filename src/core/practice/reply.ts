import type { Dialogue, DialogueLine, Lesson, Utterance } from '../content/schema'
import { shuffle, type Random } from './quiz'

const REPLY_OPTIONS = 3

/** Các câu để người học chọn khi tới lượt: một câu đúng, còn lại lấy từ lời thoại và câu trong bài. */
export function replyOptions(
  { dialogue, phrases }: Pick<Lesson, 'phrases'> & { dialogue: Dialogue },
  line: DialogueLine,
  random: Random = Math.random,
): Utterance[] {
  const pool: readonly Utterance[] = [...dialogue.lines.filter((item) => item.role === line.role), ...phrases]
  const others = pool.filter(
    (item, index) => item.meaning !== line.meaning && pool.findIndex((other) => other.meaning === item.meaning) === index,
  )
  return shuffle([line, ...shuffle(others, random).slice(0, REPLY_OPTIONS - 1)], random)
}
