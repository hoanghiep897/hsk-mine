import type { AudioRef } from './schema'

/** Một file cần thu: tên không có đuôi, dùng chung cho mọi câu có cùng chữ và cùng pinyin. */
export type Recording = { file: string; hanzi: string; pinyin: string }

const SLOW_SUFFIX = '-cham'
const EXTENSIONS = ['.mp3', '.m4a']
const FOLDER = 'audio/'

type Json = null | boolean | number | string | readonly Json[] | { readonly [key: string]: Json }

/** Bỏ dấu câu và chữ hoa: “你好” và “你好！” dùng chung một file. */
export const recordingKey = (hanzi: unknown, pinyin: unknown) =>
  `${String(hanzi)}|${String(pinyin)}`.replace(/[^\p{L}\p{N}\p{M}|]/gu, '').toLowerCase()

function audioRef(file: string, found: ReadonlySet<string>): AudioRef {
  const pathOf = (name: string) => {
    const extension = EXTENSIONS.find((item) => found.has(name + item))
    return extension ? `${FOLDER}${name}${extension}` : null
  }
  return { normal: pathOf(file), slow: pathOf(file + SLOW_SUFFIX) }
}

/** Trả về bản sao của dữ liệu, trong đó mỗi câu trỏ tới file thu âm đang có. `found` là đường dẫn tính từ thư mục audio. */
export function linkRecordings(content: Json, recordings: readonly Recording[], found: ReadonlySet<string>): Json {
  const files = new Map(recordings.map(({ file, hanzi, pinyin }) => [recordingKey(hanzi, pinyin), file]))
  const visit = (node: Json): Json => {
    if (node === null || typeof node !== 'object') return node
    if (Array.isArray(node)) return node.map(visit)
    const entries = Object.entries(node).map(([key, value]): [string, Json] => [key, visit(value)])
    const item = Object.fromEntries(entries)
    const file = 'audio' in item ? files.get(recordingKey(item.hanzi, item.pinyin)) : undefined
    return file ? { ...item, audio: audioRef(file, found) } : item
  }
  return visit(content)
}

/** File có trong thư mục nhưng tên không khớp dòng nào trong bảng thu âm. */
export function unknownFiles(recordings: readonly Recording[], found: ReadonlySet<string>): string[] {
  const known = new Set(recordings.flatMap(({ file }) => EXTENSIONS.flatMap((item) => [file + item, file + SLOW_SUFFIX + item])))
  return [...found].filter((path) => !known.has(path)).toSorted()
}

export function missingFiles(recordings: readonly Recording[], found: ReadonlySet<string>): string[] {
  return recordings.filter(({ file }) => audioRef(file, found).normal === null).map(({ file }) => file)
}
