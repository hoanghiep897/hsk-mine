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

export function matchesSearch(query: string, fields: readonly string[]): boolean {
  const key = toSearchKey(query)
  if (key === '') return true
  const compact = key.replaceAll(' ', '')
  return fields.some((field) => {
    const target = toSearchKey(field)
    // So thêm bản viết liền, vì người học hay gõ "nihao".
    return target.includes(key) || target.replaceAll(' ', '').includes(compact)
  })
}
