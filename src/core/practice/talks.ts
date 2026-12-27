import type { Utterance } from '../content/schema'
import { shuffle, type Random } from './quiz'

/** Một đoạn nghe liền mạch: hội thoại của tập, hoặc đoạn đã nghe trong Nghe lén. */
export type Talk<Speaker extends string = string> = {
  id: string
  /** Số thứ tự của tập. */
  order: number
  title: string
  lines: readonly (Utterance & { speaker: Speaker })[]
}
export type TalkLine<Speaker extends string = string> = Utterance & { speaker: Speaker; talk: Talk<Speaker> }

/**
 * Lời của các đoạn, nối liền nhau để nghe một mạch. Đoạn của tập mới nhất đứng đầu, các đoạn cũ thì xáo, để ngày nào
 * cũng gặp lại đoạn khác nhau. Trong đoạn thì giữ đúng thứ tự.
 */
export function talkLines<Speaker extends string>(talks: readonly Talk<Speaker>[], random: Random = Math.random): TalkLine<Speaker>[] {
  const [newest, ...older] = talks.toSorted((a, b) => b.order - a.order)
  if (!newest) return []
  return [newest, ...shuffle(older, random)].flatMap((talk) => talk.lines.map((line) => ({ ...line, talk })))
}
