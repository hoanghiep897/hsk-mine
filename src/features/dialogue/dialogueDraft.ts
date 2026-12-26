import { z } from 'zod'

const draftSchema = z.object({
  savedAt: z.number(),
  /** Câu đang dừng, tính từ 0. */
  index: z.int().positive(),
  mode: z.enum(['chon', 'tu-noi']),
  isSwapped: z.boolean(),
})
export type DialogueDraft = Readonly<Omit<z.infer<typeof draftSchema>, 'savedAt'>>

const MAX_AGE_MS = 7 * 86_400_000
const keyOf = (lessonId: string) => `nghe-noi:hoi-thoai-do:${lessonId}`

/** Đoạn đóng vai đang dở. null khi không có, quá cũ, hỏng, hoặc đoạn hội thoại đã ngắn lại. */
export function findDialogueDraft(lessonId: string, lineCount: number): DialogueDraft | null {
  try {
    const text = localStorage.getItem(keyOf(lessonId))
    const parsed = draftSchema.safeParse(text === null ? null : JSON.parse(text))
    if (!parsed.success) return null
    const { savedAt, ...draft } = parsed.data
    return draft.index < lineCount && Date.now() - savedAt < MAX_AGE_MS ? draft : null
  } catch (cause) {
    console.warn('Bỏ qua đoạn đóng vai dở không đọc được', cause)
    return null
  }
}

export function saveDialogueDraft(lessonId: string, draft: DialogueDraft): void {
  try {
    localStorage.setItem(keyOf(lessonId), JSON.stringify({ ...draft, savedAt: Date.now() }))
  } catch (cause) {
    console.warn('Không lưu được đoạn đóng vai dở', cause)
  }
}

export function removeDialogueDraft(lessonId: string): void {
  try {
    localStorage.removeItem(keyOf(lessonId))
  } catch (cause) {
    console.warn('Không xóa được đoạn đóng vai dở', cause)
  }
}
