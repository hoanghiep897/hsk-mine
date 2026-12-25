export type Random = () => number

export type Question<T> = { target: T; options: readonly T[] }

export function shuffle<T>(items: readonly T[], random: Random = Math.random): T[] {
  return items
    .map((item) => ({ item, key: random() }))
    .toSorted((a, b) => a.key - b.key)
    .map(({ item }) => item)
}

/** Mỗi mục thành một câu hỏi, kèm các đáp án nhiễu lấy từ cùng danh sách. */
export function buildQuestions<T>(
  items: readonly T[],
  optionCount: number,
  random: Random = Math.random,
): Question<T>[] {
  return shuffle(items, random).map((target) => {
    const others = shuffle(items.filter((item) => item !== target), random).slice(0, optionCount - 1)
    return { target, options: shuffle([target, ...others], random) }
  })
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
