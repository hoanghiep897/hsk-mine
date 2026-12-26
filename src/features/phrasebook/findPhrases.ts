import { lessons, patterns } from '../../core/content/loadContent'
import type { Utterance } from '../../core/content/schema'
import { hasEveryWord, matchesSearch } from '../../core/content/search'
import { buildSentence } from '../../core/practice/patterns'

/** Một câu trong sổ: câu của bài học, hoặc câu ghép từ khung. */
export type Entry = Pick<Utterance, 'id' | 'hanzi' | 'pinyin' | 'meaning' | 'audio'>
export type EntryGroup = { title: string; entries: readonly Entry[] }

const LESSON_GROUPS: readonly EntryGroup[] = lessons.map(({ title, phrases }) => ({ title, entries: phrases }))

const lessonHanzi = new Set(lessons.flatMap(({ phrases }) => phrases.map((phrase) => phrase.hanzi)))
/** Câu ghép chỉ hiện khi tìm, để sổ không dài thêm. */
const BUILT_GROUP: EntryGroup = {
  title: 'Câu ghép từ khung đã học',
  entries: patterns
    .flatMap((pattern) => pattern.words.map((word) => ({ id: `${pattern.id}-${word.hanzi}`, ...buildSentence(pattern, word) })))
    .filter((entry) => !lessonHanzi.has(entry.hanzi)),
}

const filterGroups = (groups: readonly EntryGroup[], isMatch: (entry: Entry) => boolean): EntryGroup[] =>
  groups.map(({ title, entries }) => ({ title, entries: entries.filter(isMatch) })).filter(({ entries }) => entries.length > 0)

/** Gõ "khách sạn" thì đưa thêm cả bài Khách sạn, trừ những câu đã hiện ở trên. */
function lessonsNamed(query: string, shown: readonly EntryGroup[]): EntryGroup[] {
  const shownIds = new Set(shown.flatMap(({ entries }) => entries.map(({ id }) => id)))
  const named = LESSON_GROUPS.filter(({ title }) => hasEveryWord(query, title))
  return filterGroups(named, ({ id }) => !shownIds.has(id)).map(({ title, entries }) => ({ title: `Cả bài ${title}`, entries }))
}

/** Khớp cả cụm trước. Không có thì tìm câu có đủ các từ, không cần đúng thứ tự. */
export function findPhrases(query: string): readonly EntryGroup[] {
  if (query.trim() === '') return LESSON_GROUPS
  const all = [...LESSON_GROUPS, BUILT_GROUP]
  const exact = filterGroups(all, (entry) => matchesSearch(query, [entry.meaning, entry.pinyin, entry.hanzi]))
  const found = exact.length > 0 ? exact : filterGroups(all, (entry) => hasEveryWord(query, entry.meaning))
  return [...found, ...lessonsNamed(query, found)]
}

const ENTRIES = new Map([...LESSON_GROUPS, BUILT_GROUP].flatMap(({ entries }) => entries.map((entry) => [entry.id, entry] as const)))

/** Các câu đã ghim, giữ nguyên thứ tự. Bỏ qua câu đã bị gỡ khỏi bài. */
export const pinnedEntries = (ids: readonly string[]): Entry[] => ids.flatMap((id) => ENTRIES.get(id) ?? [])
