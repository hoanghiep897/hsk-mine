import type { Dialogue, DialogueLine, Lesson, Utterance } from '../content/schema'
import { shuffle, type Random } from './quiz'

const REPLY_OPTIONS = 3

const wordsOnly = (pinyin: string) => pinyin.toLowerCase().replace(/[^\p{L}\p{M}]/gu, '')

/** Các câu để người học chọn khi tới lượt: một câu đúng, còn lại lấy từ lời thoại và câu trong bài. */
export function replyOptions(
  { dialogue, phrases }: Pick<Lesson, 'phrases'> & { dialogue: Dialogue },
  line: DialogueLine,
  random: Random = Math.random,
): Utterance[] {
  const pool: readonly Utterance[] = [...dialogue.lines.filter((item) => item.role === line.role), ...phrases]
  // Hai câu chỉ khác dấu câu thì đọc lên y như nhau, không thể đứng cạnh nhau để chọn.
  const sounds = pool.map(({ pinyin }) => wordsOnly(pinyin))
  const own = wordsOnly(line.pinyin)
  const isFirst = (index: number) =>
    pool.findIndex(({ meaning }, at) => meaning === pool[index].meaning || sounds[at] === sounds[index]) === index
  const others = pool.filter(({ meaning }, index) => meaning !== line.meaning && sounds[index] !== own && isFirst(index))
  return shuffle([line, ...shuffle(others, random).slice(0, REPLY_OPTIONS - 1)], random)
}
