import { lessons, patterns } from '../../core/content/loadContent'
import type { Utterance } from '../../core/content/schema'
import { hasEveryWord, searchRank } from '../../core/content/search'
import { buildSentence } from '../../core/practice/patterns'

/** Một câu trong sổ: câu của bài học, hoặc câu ghép từ khung. */
export type Entry = Pick<Utterance, 'id' | 'hanzi' | 'pinyin' | 'meaning' | 'audio'>
export type EntryGroup = { title: string; entries: readonly Entry[] }

const LESSON_GROUPS: readonly EntryGroup[] = lessons.map(({ title, phrases }) => ({ title, entries: phrases }))

const lessonHanzi = new Set(lessons.flatMap(({ phrases }) => phrases.map((phrase) => phrase.hanzi)))
/** Câu ghép chỉ hiện khi tìm, để sổ không dài thêm. */
const BUILT_GROUP: EntryGroup = {
  title: 'Câu ghép thêm',
  entries: patterns
    .flatMap((pattern) => pattern.words.map((word) => ({ id: `${pattern.id}-${word.hanzi}`, ...buildSentence(pattern, word) })))
    .filter((entry) => !lessonHanzi.has(entry.hanzi)),
}

/** Những câu cần nói ngay khi có chuyện, đặt sẵn ở đầu sổ để không phải tìm. */
export const URGENT_IDS: readonly string[] = [
  'goi-giup-警察',
  'goi-giup-救护车',
  'l10-goi-bac-si',
  'l12-giup-mot-chut',
  'l06-lac-duong',
  'l21-het-pin',
  'tim-khong-thay-钱包',
  'l06-nha-ve-sinh',
  'l02-nghe-khong-hieu',
  'biet-noi-tieng-英语',
]

const filterGroups = (groups: readonly EntryGroup[], isMatch: (entry: Entry, title: string) => boolean): EntryGroup[] =>
  groups
    .map(({ title, entries }) => ({ title, entries: entries.filter((entry) => isMatch(entry, title)) }))
    .filter(({ entries }) => entries.length > 0)

/** Gõ "khách sạn" thì đưa thêm cả bài Khách sạn, trừ những câu đã hiện ở trên. */
function lessonsNamed(query: string, shown: readonly EntryGroup[]): EntryGroup[] {
  const shownIds = new Set(shown.flatMap(({ entries }) => entries.map(({ id }) => id)))
  const named = LESSON_GROUPS.filter(({ title }) => hasEveryWord(query, title))
  return filterGroups(named, ({ id }) => !shownIds.has(id)).map(({ title, entries }) => ({ title: `Cả bài ${title}`, entries }))
}

/**
 * Chỉ giữ những câu khớp sát nhất: gõ "đá" thì ra "nước đá", không ra mọi câu có chữ "đã". Không câu bài học nào khớp thì
 * tìm thêm câu có đủ các từ, không cần đúng thứ tự. Tính cả tên bài: "vé tàu" ra câu "mua một vé" của bài Đi tàu cao tốc.
 * Riêng tên bài đã đủ các từ thì thôi, cả bài đó được đưa xuống cuối.
 */
export function findPhrases(query: string): readonly EntryGroup[] {
  if (query.trim() === '') return [{ title: 'Khi cần gấp', entries: entriesById(URGENT_IDS) }, ...LESSON_GROUPS]
  const all = [...LESSON_GROUPS, BUILT_GROUP]
  const ranks = new Map(all.flatMap(({ entries }) => entries.map((entry) => [entry, searchRank(query, [entry.meaning, entry.pinyin, entry.hanzi])])))
  const best = Math.max(...ranks.values())
  const isBest = (entry: Entry) => best > 0 && ranks.get(entry) === best
  const closest = filterGroups(all, isBest)
  const hasLesson = closest.some(({ title }) => title !== BUILT_GROUP.title)
  const found = hasLesson
    ? closest
    : filterGroups(all, (entry, title) => isBest(entry) || (!hasEveryWord(query, title) && hasEveryWord(query, `${entry.meaning} ${title}`)))
  return [...found, ...lessonsNamed(query, found)]
}

const NEAR_SHOWN = 6
/** Từ có trong quá nhiều câu, như "tôi", "không", thì giống nhau cũng chẳng nói lên điều gì. */
const COMMON_SHARE = 0.08
/** Kém câu đứng đầu quá xa thì bỏ. */
const CLOSE_ENOUGH = 0.25

/** Không câu nào khớp thì đưa vài câu gần giống: có chung từ với câu đã gõ, từ càng hiếm càng đáng kể. */
export function nearPhrases(query: string): readonly Entry[] {
  const entries = [...ENTRIES.values()]
  const words = [...new Set(query.trim().split(/\s+/))].map((word) => {
    const matches = new Set(entries.filter(({ meaning }) => hasEveryWord(word, meaning)))
    return { matches, weight: matches.size === 0 || matches.size > entries.length * COMMON_SHARE ? 0 : 1 / matches.size }
  })
  const scored = entries
    .map((entry) => ({ entry, score: words.reduce((sum, { matches, weight }) => (matches.has(entry) ? sum + weight : sum), 0) }))
    .filter(({ score }) => score > 0)
    .toSorted((a, b) => b.score - a.score)
  return scored
    .filter(({ score }) => score >= scored[0].score * CLOSE_ENOUGH)
    .slice(0, NEAR_SHOWN)
    .map(({ entry }) => entry)
}

/** Lấy những câu đầu, bỏ nhóm trống. Gõ mới một chữ cái thì có mấy trăm câu khớp, vẽ hết sẽ khựng máy yếu. */
export function firstEntries(groups: readonly EntryGroup[], limit: number): EntryGroup[] {
  return groups.reduce<EntryGroup[]>((kept, { title, entries }) => {
    const room = limit - countEntries(kept)
    return room > 0 ? [...kept, { title, entries: entries.slice(0, room) }] : kept
  }, [])
}
export const countEntries = (groups: readonly EntryGroup[]): number => groups.reduce((sum, { entries }) => sum + entries.length, 0)

const ENTRIES = new Map([...LESSON_GROUPS, BUILT_GROUP].flatMap(({ entries }) => entries.map((entry) => [entry.id, entry] as const)))

/** Các câu theo id, giữ nguyên thứ tự. Bỏ qua câu đã bị gỡ khỏi bài. */
export const entriesById = (ids: readonly string[]): Entry[] => ids.flatMap((id) => ENTRIES.get(id) ?? [])
