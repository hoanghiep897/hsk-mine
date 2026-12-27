export type Random = () => number

export type Question<T> = { target: T; options: readonly T[] }

export function shuffle<T>(items: readonly T[], random: Random = Math.random): T[] {
  return items
    .map((item) => ({ item, key: random() }))
    .toSorted((a, b) => a.key - b.key)
    .map(({ item }) => item)
}

/** Mỗi bộ âm cho một câu hỏi. Giữ nguyên thứ tự đáp án để người học quen vị trí. */
export function buildSetQuestions<T>(
  sets: readonly { sounds: readonly T[] }[],
  count: number,
  random: Random = Math.random,
): Question<T>[] {
  const all = sets.flatMap((set) => set.sounds.map((target) => ({ target, options: set.sounds })))
  return shuffle(all, random).slice(0, count)
}

/** Xáo rồi đưa những mục vừa hỏi ở lượt trước xuống cuối, để bấm "Chơi lại" thì gặp câu khác. */
export function freshFirst<T>(items: readonly T[], wasAsked: (item: T) => boolean, random: Random = Math.random): T[] {
  return shuffle(items, random).toSorted((a, b) => Number(wasAsked(a)) - Number(wasAsked(b)))
}
