import { createContext, useContext } from 'react'
import { z } from 'zod'
import { lessons, toneSets } from '../../core/content/loadContent'
import type { Step } from '../../core/practice/leg'

export type Item = { step: Step; isRetry: boolean }

/** Trạng thái của một chặng đang học dở. */
export type LegDraft = {
  queue: readonly Item[]
  index: number
  /** Các câu trả lời sai, để hẹn ôn sớm. */
  missed: readonly string[]
  missCount: number
}

export interface LegDrafts {
  find(key: string): LegDraft | undefined
  save(key: string, draft: LegDraft): void
  remove(key: string): void
}

const STORAGE_KEY = 'nghe-noi:chang-do:'
/** Bỏ dở lâu hơn thế này thì học lại từ đầu chặng cho nhớ. */
const MAX_AGE_MS = 7 * 86_400_000
const REF = '@'

/**
 * Câu, âm và thẻ mẹo được lưu bằng tên, lúc đọc thì lấy lại đúng đối tượng trong nội dung.
 * Nhờ vậy sửa nội dung xong bản lưu cũ vẫn khớp, và các màn vẫn so sánh đáp án bằng ===.
 */
const contentByRef: ReadonlyMap<string, object> = new Map<string, object>([
  ...lessons.flatMap((lesson) => [
    ...lesson.phrases.map((phrase) => [REF + phrase.id, phrase] as const),
    ...lesson.intro.map((card, index) => [`${REF}${lesson.id}/meo/${index}`, card] as const),
  ]),
  ...toneSets.flatMap((set) => set.sounds).map((sound) => [REF + sound.id, sound] as const),
])
const refOf: ReadonlyMap<unknown, string> = new Map([...contentByRef].map(([ref, item]) => [item, ref]))

const STEP_KINDS = ['mo-dau', 'meo', 'doan', 'nghe', 'xep', 'thanh', 'ghep', 'noi'] as const satisfies readonly Step['kind'][]
const savedSchema = z
  .object({
    savedAt: z.number(),
    draft: z.object({
      queue: z.array(z.object({ step: z.looseObject({ kind: z.enum(STEP_KINDS) }), isRetry: z.boolean() })).min(1),
      index: z.int().nonnegative(),
      missed: z.array(z.string()),
      missCount: z.int().nonnegative(),
    }),
  })
  .refine(({ draft }) => draft.index < draft.queue.length)

export function serializeDraft(draft: LegDraft, now: Date): string {
  return JSON.stringify({ savedAt: now.getTime(), draft }, (_key, value: unknown) => refOf.get(value) ?? value)
}

/** Trả về undefined khi bản lưu hỏng, quá cũ, hoặc có câu đã bị gỡ khỏi bài. */
export function parseDraft(text: string, now: Date): LegDraft | undefined {
  try {
    const raw: unknown = JSON.parse(text, (_key, value: unknown) => {
      if (typeof value !== 'string' || !value.startsWith(REF)) return value
      const item = contentByRef.get(value)
      if (!item) throw new Error(`Không còn nội dung ${value}`)
      return item
    })
    if (!savedSchema.safeParse(raw).success) return undefined
    // Dùng bản gốc chứ không dùng bản zod trả về, vì zod chép lại đối tượng.
    const { savedAt, draft } = raw as { savedAt: number; draft: LegDraft }
    return now.getTime() - savedAt < MAX_AGE_MS ? draft : undefined
  } catch (cause) {
    console.warn('Bỏ qua chặng học dở không đọc được', cause)
    return undefined
  }
}

/** Trình duyệt chặn lưu trữ thì vẫn giữ trong bộ nhớ, đủ để thoát ra rồi quay lại. */
function attempt<T>(work: () => T): T | undefined {
  try {
    return work()
  } catch (cause) {
    console.warn('Không lưu được chặng học dở', cause)
    return undefined
  }
}

/** Giữ chặng học dở trên máy, vì điện thoại hay tải lại trang khi chuyển sang app khác. */
export function createLegDrafts(): LegDrafts {
  const drafts = new Map<string, LegDraft>()
  return {
    find(key) {
      const text = drafts.has(key) ? null : attempt(() => localStorage.getItem(STORAGE_KEY + key))
      return text ? parseDraft(text, new Date()) : drafts.get(key)
    },
    save(key, draft) {
      drafts.set(key, draft)
      attempt(() => localStorage.setItem(STORAGE_KEY + key, serializeDraft(draft, new Date())))
    },
    remove(key) {
      drafts.delete(key)
      attempt(() => localStorage.removeItem(STORAGE_KEY + key))
    },
  }
}

export const legKey = (lessonId: string, legIndex: number) => `${lessonId}/${legIndex}`

export const LegDraftsContext = createContext<LegDrafts>(createLegDrafts())

/** Số bước còn lại của chặng học dở, hoặc null nếu chưa học dở. */
export function useStepsLeft(lessonId: string, legIndex: number): number | null {
  const draft = useContext(LegDraftsContext).find(legKey(lessonId, legIndex))
  return draft ? draft.queue.length - draft.index : null
}
