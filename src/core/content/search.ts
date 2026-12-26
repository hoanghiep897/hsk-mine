import { stripTone } from './pinyin'

/** Bỏ dấu tiếng Việt, dấu thanh pinyin và khoảng trắng thừa để tìm không cần gõ dấu. */
export function toSearchKey(text: string): string {
  return stripTone(text)
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replaceAll('đ', 'd')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim()
}

/** Cách gọi khác của cùng một việc, ghi không dấu: gõ bên trái thì tìm bên phải. */
const SAME_MEANING: ReadonlyMap<string, string> = new Map([
  ['toilet', 'nha ve sinh'],
  ['wc', 'nha ve sinh'],
  ['menu', 'thuc don'],
  ['thanh toan', 'tinh tien'],
  ['tra tien', 'tinh tien'],
  ['giam gia', 're hon'],
  ['mac ca', 're hon'],
  ['khong cay', 'dung cho cay'],
  ['passport', 'ho chieu'],
  ['metro', 'tau dien ngam'],
])

export function matchesSearch(query: string, fields: readonly string[]): boolean {
  const typed = toSearchKey(query)
  if (typed === '') return true
  const key = SAME_MEANING.get(typed) ?? typed
  const compact = key.replaceAll(' ', '')
  return fields.some((field) => {
    const target = toSearchKey(field)
    // So thêm bản viết liền, vì người học hay gõ "nihao".
    return target.includes(key) || target.replaceAll(' ', '').includes(compact)
  })
}

/** Có đủ các từ đã gõ, không cần đúng thứ tự: "tiền bao nhiêu" vẫn ra "Bao nhiêu tiền?". */
export function hasEveryWord(query: string, text: string): boolean {
  const words = new Set(toSearchKey(text).split(' '))
  return toSearchKey(query).split(' ').every((word) => words.has(word))
}
