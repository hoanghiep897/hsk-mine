import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { z } from 'zod'
import { splitPinyin } from '../../src/core/content/pinyin'
import { recordingKey, type Recording } from '../../src/core/content/recordings'

/** Một dòng để đọc trước micro. */
export type StudioLine = Recording & {
  meaning: string
  /** Cách đọc thật khi có biến điệu, null khi đọc đúng như pinyin. */
  spoken: string | null
  /** Câu còn chờ người bản xứ xem, chưa nên thu. */
  needsCheck: boolean
}

const itemSchema = z.object({
  hanzi: z.string(),
  pinyin: z.string(),
  audio: z.object({}),
  meaning: z.string().default(''),
  sandhi: z.array(z.object({ index: z.number(), spoken: z.string() })).default([]),
  review: z.object({ status: z.string(), reason: z.string().nullish() }).optional(),
})
type Item = z.infer<typeof itemSchema>

/** Lời ghi ở những câu chỉ chưa chắc âm Hán Việt: vẫn thu được. */
const SURE_CHINESE = 'Câu tiếng Trung thì chắc chắn'
const isWaiting = ({ review }: Item) => review?.status === 'can-kiem-tra' && !review.reason?.includes(SURE_CHINESE)

function itemsIn(node: unknown): Item[] {
  if (typeof node !== 'object' || node === null) return []
  const own = itemSchema.safeParse(node)
  return [...(own.success ? [own.data] : []), ...Object.values(node).flatMap(itemsIn)]
}

/** Trong nội dung có chỗ ghi "ní", có chỗ ghi "Ní" cho cùng một câu. */
const withCaseOf = (syllable: string, read: string) =>
  (syllable[0] === syllable[0].toLowerCase() ? read[0].toLowerCase() : read[0].toUpperCase()) + read.slice(1)

/** Thay từng âm tiết bằng cách đọc thật, giữ nguyên khoảng trắng và dấu câu. */
export function spokenPinyin(pinyin: string, sandhi: Item['sandhi']): string | null {
  const syllables = splitPinyin(pinyin)
  if (sandhi.length === 0 || !syllables) return null
  const { text, from } = syllables.reduce(
    (done, { text: syllable }, index) => {
      const at = pinyin.indexOf(syllable, done.from)
      const read = withCaseOf(syllable, sandhi.find((item) => item.index === index)?.spoken ?? syllable)
      return { text: done.text + pinyin.slice(done.from, at) + read, from: at + syllable.length }
    },
    { text: '', from: 0 },
  )
  return text + pinyin.slice(from)
}

const RECORDINGS_FILE = 'recordings.json'

/** Đọc bảng thu âm và mọi file nội dung trong thư mục. */
export function readStudioLines(contentDir: string): StudioLine[] {
  const readJson = (name: string): unknown => JSON.parse(readFileSync(join(contentDir, name), 'utf8'))
  const names = readdirSync(contentDir, { recursive: true, encoding: 'utf8' }).filter((name) => name.endsWith('.json') && name !== RECORDINGS_FILE)
  return studioLines(readJson(RECORDINGS_FILE) as readonly Recording[], names.map(readJson))
}

/** Ghép bảng thu âm với nội dung bài học, để người đọc thấy đủ cách đọc, nghĩa và câu nào phải chờ. */
export function studioLines(recordings: readonly Recording[], contents: readonly unknown[]): StudioLine[] {
  const items = Map.groupBy(contents.flatMap(itemsIn), ({ hanzi, pinyin }) => recordingKey(hanzi, pinyin))
  return recordings.map((recording) => {
    const same = items.get(recordingKey(recording.hanzi, recording.pinyin)) ?? []
    return {
      ...recording,
      meaning: same.find(({ meaning }) => meaning !== '')?.meaning ?? '',
      spoken: spokenPinyin(recording.pinyin, same.find(({ sandhi }) => sandhi.length > 0)?.sandhi ?? []),
      needsCheck: same.some(isWaiting),
    }
  })
}
