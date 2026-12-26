/** Gắn các file trong public/audio vào nội dung. Chạy lại bao nhiêu lần cũng được. */
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { join, relative, sep } from 'node:path'
import { z } from 'zod'
import { linkRecordings, missingFiles, unknownFiles } from '../src/core/content/recordings'

const CONTENT_DIR = 'content'
const AUDIO_DIR = 'public/audio'
const RECORDINGS_FILE = join(CONTENT_DIR, 'recordings.json')
const recordingsSchema = z.array(z.object({ file: z.string().min(1), hanzi: z.string().min(1), pinyin: z.string().min(1) }).strict())

const filesIn = (folder: string): string[] =>
  existsSync(folder)
    ? readdirSync(folder, { recursive: true, withFileTypes: true })
        .filter((entry) => entry.isFile() && !entry.name.startsWith('.'))
        .map((entry) => join(entry.parentPath, entry.name))
    : []

const recordings = recordingsSchema.parse(JSON.parse(readFileSync(RECORDINGS_FILE, 'utf8')))
const audioFiles = filesIn(AUDIO_DIR)
const emptyFiles = audioFiles.filter((path) => statSync(path).size === 0)
const found = new Set(
  audioFiles.filter((path) => !emptyFiles.includes(path)).map((path) => relative(AUDIO_DIR, path).split(sep).join('/').normalize('NFC')),
)

for (const path of filesIn(CONTENT_DIR).filter((name) => name.endsWith('.json') && name !== RECORDINGS_FILE)) {
  const before = JSON.parse(readFileSync(path, 'utf8'))
  const after = linkRecordings(before, recordings, found)
  // Chỉ ghi khi có thay đổi, để không đụng tới các file khác.
  if (JSON.stringify(before) !== JSON.stringify(after)) writeFileSync(path, `${JSON.stringify(after, null, 2)}\n`)
}

const missing = missingFiles(recordings, found)
console.log(`Đã có ${recordings.length - missing.length}/${recordings.length} file thu âm.`)
if (missing.length > 0) console.log(`Còn thiếu ${missing.length} file, ví dụ: ${missing.slice(0, 5).join(', ')}`)
for (const path of emptyFiles) console.log(`File rỗng, đã bỏ qua: ${path}`)
for (const path of unknownFiles(recordings, found)) console.log(`Tên không khớp bảng thu âm: ${path}`)
