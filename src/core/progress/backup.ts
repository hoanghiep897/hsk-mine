import { z } from 'zod'
import { reviewCardSchema } from '../srs/scheduler'
import { lessonProgressSchema } from './progress'
import { dailyLogSchema } from './today'

export const BACKUP_APP = 'nghe-noi-tieng-trung'
const BACKUP_VERSION = 1

export const settingsSchema = z
  .object({
    theme: z.enum(['auto', 'light', 'dark']),
    showHanzi: z.boolean(),
    // Các mục thêm sau: có giá trị mặc định để đọc được dữ liệu và file sao lưu cũ.
    sounds: z.boolean().default(true),
    /** Rung khi trả lời, chỉ có tác dụng trên máy cho phép rung. */
    vibration: z.boolean().default(true),
    /** Kỷ lục của Thử thách 60 giây. */
    bestSprint: z.number().int().nonnegative().default(0),
    /** Đã học bao nhiêu ngày ở lần sao lưu gần nhất. */
    savedDays: z.number().int().nonnegative().default(0),
    /** Đã đọc lời mời thêm app vào màn hình chính. */
    isInstallHidden: z.boolean().default(false),
    /** Câu đã ghim trong Sổ câu, mới ghim nằm trước. */
    pinned: z.array(z.string()).default([]),
    /** Các đoạn Nghe lén đã trả lời xong, ghi theo mã bài. */
    heard: z.array(z.string()).default([]),
    /** Việc đã xong trong ngày học gần nhất. */
    today: dailyLogSchema.nullable().default(null),
  })
  .strict()
export type Settings = Readonly<z.infer<typeof settingsSchema>>
export const DEFAULT_SETTINGS: Settings = { theme: 'auto', showHanzi: true, sounds: true, vibration: true, bestSprint: 0, savedDays: 0, isInstallHidden: false, pinned: [], heard: [], today: null }

const snapshotSchema = z
  .object({
    cards: z.array(reviewCardSchema),
    lessons: z.array(lessonProgressSchema),
    days: z.array(z.iso.date()),
    settings: settingsSchema,
  })
  .strict()
/** Toàn bộ dữ liệu của người học. */
export type Snapshot = Readonly<z.infer<typeof snapshotSchema>>

const backupSchema = z
  .object({
    app: z.literal(BACKUP_APP),
    version: z.literal(BACKUP_VERSION),
    exportedAt: z.iso.datetime(),
    data: snapshotSchema,
  })
  .strict()

export function serializeBackup(data: Snapshot, now: Date): string {
  return JSON.stringify({ app: BACKUP_APP, version: BACKUP_VERSION, exportedAt: now.toISOString(), data }, null, 2)
}

export type ParsedBackup = { ok: true; data: Snapshot; exportedAt: string } | { ok: false; message: string }

export function parseBackup(text: string): ParsedBackup {
  let raw: unknown
  try {
    raw = JSON.parse(text)
  } catch {
    return { ok: false, message: 'File này không phải JSON. Hãy chọn đúng file sao lưu của app.' }
  }
  const result = backupSchema.safeParse(raw)
  if (result.success) return { ok: true, data: result.data.data, exportedAt: result.data.exportedAt }
  const isOurs = typeof raw === 'object' && raw !== null && 'app' in raw && raw.app === BACKUP_APP
  return {
    ok: false,
    message: isOurs
      ? 'File sao lưu bị hỏng hoặc thuộc phiên bản khác. Dữ liệu hiện tại vẫn giữ nguyên.'
      : 'File này không phải bản sao lưu của app.',
  }
}
