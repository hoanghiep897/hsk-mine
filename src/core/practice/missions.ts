import type { Lesson, Mission, MissionEnd, MissionStep, Overheard, Utterance } from '../content/schema'

type Line = Utterance & { pitch?: number }
/** Câu nói kèm số thứ tự của bài dạy nó. */
export type LineSource = { line: Line; order: number }
export type LineIndex = ReadonlyMap<string, LineSource>

export function indexLines(lessons: readonly Lesson[], overheard: readonly Overheard[]): LineIndex {
  const orders = new Map(lessons.map(({ id, order }) => [id, order]))
  return new Map<string, LineSource>([
    ...lessons.flatMap(({ order, phrases, dialogue }) =>
      [...phrases, ...dialogue.lines].map((line) => [line.id, { line, order }] as const),
    ),
    ...overheard.flatMap(({ lesson, lines }) => lines.map((line) => [line.id, { line, order: orders.get(lesson) ?? Infinity }] as const)),
  ])
}

export function findLine(index: LineIndex, id: string): Line {
  const source = index.get(id)
  if (!source) throw new Error(`Câu "${id}" không tồn tại`)
  return source.line
}

const lineIds = ({ steps, ends }: Mission): string[] => [
  ...steps.flatMap(({ them, choices }) => [...(them ? [them] : []), ...choices.map(({ say }) => say)]),
  ...ends.flatMap(({ them }) => them ?? []),
]

/** Học xong tập này thì biết hết các câu trong nhiệm vụ. */
export const neededEpisode = (mission: Mission, index: LineIndex): number => neededOrder(lineIds(mission), index)

/** Số thứ tự của tập muộn nhất dạy một trong các câu này. */
export const neededOrder = (ids: readonly string[], index: LineIndex): number =>
  Math.max(...ids.map((id) => index.get(id)?.order ?? Infinity))

/** Lời thoại dùng từ của cả bài, nên phải học hết mọi bài có mặt trong nhiệm vụ. */
export const isMissionOpen = (mission: Mission, index: LineIndex, lessons: readonly Lesson[], learnedIds: ReadonlySet<string>): boolean =>
  areLinesTaught(lineIds(mission), index, lessons, learnedIds)

/** Đã học hết các bài có mặt trong những câu này. */
export function areLinesTaught(ids: readonly string[], index: LineIndex, lessons: readonly Lesson[], learnedIds: ReadonlySet<string>): boolean {
  const orders = new Set(ids.map((id) => index.get(id)?.order))
  return lessons.filter(({ order }) => orders.has(order)).every(({ phrases }) => phrases.every(({ id }) => learnedIds.has(id)))
}

export const findStep = (mission: Mission, id: string): MissionStep | undefined => mission.steps.find((step) => step.id === id)
export const findEnd = (mission: Mission, id: string): MissionEnd | undefined => mission.ends.find((end) => end.id === id)

export const nextIds = (mission: Mission, id: string): string[] => findStep(mission, id)?.choices.map(({ to }) => to) ?? []

/** Số lượt ngắn nhất từ đây tới một kết cục, để vẽ thanh tiến độ. Không ra được thì là Infinity. */
export function stepsToEnd(mission: Mission, id: string, seen: readonly string[] = []): number {
  if (findEnd(mission, id)) return 0
  const next = nextIds(mission, id).filter((to) => to !== id && !seen.includes(to))
  return 1 + Math.min(Infinity, ...next.map((to) => stepsToEnd(mission, to, [...seen, id])))
}

export const endingKey = (mission: Mission, end: MissionEnd): string => `${mission.id}/${end.id}`

/** Các kết cục đã gặp của một nhiệm vụ. */
export const foundEnds = (mission: Mission, endings: readonly string[]): MissionEnd[] =>
  mission.ends.filter((end) => endings.includes(endingKey(mission, end)))

/** Mọi lượt và kết cục đi tới được, kể cả chính nơi bắt đầu. */
export function reachable(mission: Mission, from: string): readonly string[] {
  const walk = (found: readonly string[]): readonly string[] => {
    const more = found.flatMap((id) => nextIds(mission, id)).filter((id) => !found.includes(id))
    return more.length === 0 ? found : walk([...new Set([...found, ...more])])
  }
  return walk([from])
}

/** Rẽ hướng này thì không còn kết cục nào mới. */
export const isExplored = (mission: Mission, to: string, endings: readonly string[]): boolean => {
  const found = foundEnds(mission, endings).map(({ id }) => id)
  return reachable(mission, to).filter((id) => findEnd(mission, id)).every((id) => found.includes(id))
}
