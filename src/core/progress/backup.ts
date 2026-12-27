import { z } from 'zod'
import { reviewCardSchema } from '../srs/scheduler'
import { lessonProgressSchema } from './progress'
import { dailyLogSchema } from './today'

const BACKUP_APP = 'nghe-noi-tieng-trung'
const BACKUP_VERSION = 1

/** Tốc độ của nút "Nghe" thường, nhân với tốc độ gốc. */
export const PACE_RATES = { cham: 0.8, vua: 1, nhanh: 1.2 } as const
export type Pace = keyof typeof PACE_RATES

export const settingsSchema = z
  .object({
    theme: z.enum(['auto', 'light', 'dark']),
    showHanzi: z.boolean(),
    // Các mục thêm sau: có giá trị mặc định để đọc được dữ liệu và file sao lưu cũ.
    sounds: z.boolean().default(true),
    /** Rung khi trả lời, chỉ có tác dụng trên máy cho phép rung. */
    vibration: z.boolean().default(true),
    pace: z.enum(['cham', 'vua', 'nhanh']).default('vua'),
    /** Số phút muốn học mỗi ngày. '0' là không đặt. */
    goal: z.enum(['0', '15', '30', '45']).default('0'),
    /** Nghe liên tục: nghe Trung rồi nhớ nghĩa, nghe nghĩa rồi tự nói, hay nghe cả đoạn hội thoại. */
    nonstop: z.enum(['nghe', 'noi', 'thoai']).default('nghe'),
    /** Nghe liên tục có đọc cả nghĩa tiếng Việt không. */
    readsMeaning: z.boolean().default(true),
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
    /** Các kết cục đã gặp trong Tự xoay xở, ghi dạng "mã nhiệm vụ/mã kết cục". */
    endings: z.array(z.string()).default([]),
    /** Các phần đã đạt bài Thử sức, theo mã phần. */
    passedStages: z.array(z.string()).default([]),
    /** Các cuộc gọi đã nghe máy, theo mã. */
    calls: z.array(z.string()).default([]),
    /** Ngày học gần nhất đã nghe máy hoặc từ chối, để mỗi ngày chỉ có một cuộc gọi tới. */
    lastCallDay: z.iso.date().nullable().default(null),
    /** Bài tự giới thiệu: mã câu và từ đã chọn. */
    about: z.record(z.string(), z.string()).default({}),
    /** Các câu đã nói trong Ghép câu mới, theo mã: nói trơn, hay còn vấp ở lần gần nhất. */
    said: z.record(z.string(), z.enum(['tron', 'vap'])).default({}),
    /** Việc đã xong trong ngày học gần nhất. */
    today: dailyLogSchema.nullable().default(null),
  })
  .strict()
export type Settings = Readonly<z.infer<typeof settingsSchema>>
export const DEFAULT_SETTINGS: Settings = { theme: 'auto', showHanzi: true, sounds: true, vibration: true, pace: 'vua', goal: '0', nonstop: 'nghe', readsMeaning: true, bestSprint: 0, savedDays: 0, isInstallHidden: false, pinned: [], heard: [], endings: [], passedStages: [], calls: [], lastCallDay: null, about: {}, said: {}, today: null }

/**
 * Đọc cài đặt đã lưu trên máy. Mục nào hỏng thì chỉ mục đó về mặc định, mục lạ của bản app mới hơn thì bỏ qua:
 * trong này có cả câu ghim, bài tự giới thiệu và các phần đã đạt, không thể vì một mục mà mất hết.
 */
export function readSettings(value: unknown): Settings {
  const whole = settingsSchema.safeParse(value)
  if (whole.success) return whole.data
  if (typeof value !== 'object' || value === null) return DEFAULT_SETTINGS
  return Object.entries(value).reduce<Settings>((kept, [key, item]) => {
    const next = settingsSchema.safeParse({ ...kept, [key]: item })
    return next.success ? next.data : kept
  }, DEFAULT_SETTINGS)
}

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
    return { ok: false, message: 'File này bị hỏng hoặc không phải file sao lưu. Tên file sao lưu bắt đầu bằng “nghe-noi”.' }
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
