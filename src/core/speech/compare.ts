import { hanziOnly } from '../content/pinyin'
import { readNumbers } from './numbers'

export type Comparison = {
  /** Máy nghe ra đúng toàn bộ chữ trong câu. */
  isExact: boolean
  /** Câu máy nghe ra, lấy phương án gần câu mẫu nhất. */
  heard: string
  /** Từng chữ của câu mẫu và việc máy có nghe ra nó hay không. */
  chars: readonly { char: string; isHeard: boolean }[]
}

/** Chỉ số các chữ của target nằm trong chuỗi con chung dài nhất với heard. */
function matchedIndexes(target: readonly string[], heard: readonly string[]): ReadonlySet<number> {
  const table = target.reduceRight<number[][]>(
    (rows, char) => {
      const below = rows[0]
      const row = heard.reduceRight<number[]>(
        (cells, other, j) => [char === other ? below[j + 1] + 1 : Math.max(below[j], cells[0]), ...cells],
        [0],
      )
      return [row, ...rows]
    },
    [Array.from({ length: heard.length + 1 }, () => 0)],
  )
  const walk = (i: number, j: number, found: readonly number[]): readonly number[] => {
    if (i >= target.length || j >= heard.length) return found
    if (target[i] === heard[j]) return walk(i + 1, j + 1, [...found, i])
    return table[i + 1][j] >= table[i][j + 1] ? walk(i + 1, j, found) : walk(i, j + 1, found)
  }
  return new Set(walk(0, 0, []))
}

/** 2 có thể là 二 hoặc 两 tùy ngữ cảnh, nên coi như nhau khi so. */
const toComparable = (chars: readonly string[]) => chars.map((char) => (char === '两' ? '二' : char))

/** So chữ, không so âm: không nói lên được người học đọc đúng thanh điệu hay chưa. */
export function compareHeard(target: string, alternatives: readonly string[]): Comparison {
  const chars = hanziOnly(target)
  const candidates = alternatives.map((heard) => {
    const heardChars = hanziOnly(readNumbers(heard))
    return { heard, extra: heardChars.length, matched: matchedIndexes(toComparable(chars), toComparable(heardChars)) }
  })
  const best = candidates.reduce<(typeof candidates)[number] | undefined>(
    (top, item) => (top === undefined || item.matched.size > top.matched.size ? item : top),
    undefined,
  )
  const exact = candidates.find((item) => item.matched.size === chars.length && item.extra === chars.length)
  const chosen = exact ?? best
  return {
    isExact: exact !== undefined,
    heard: chosen?.heard ?? '',
    chars: chars.map((char, index) => ({ char, isHeard: chosen?.matched.has(index) ?? false })),
  }
}
