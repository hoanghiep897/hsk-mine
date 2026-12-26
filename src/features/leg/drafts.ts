import { createContext } from 'react'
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

/** Chỉ giữ trong bộ nhớ: đủ để thoát ra xem chỗ khác rồi quay lại, mất khi tắt app. */
export function createLegDrafts(): LegDrafts {
  const drafts = new Map<string, LegDraft>()
  return {
    find: (key) => drafts.get(key),
    save: (key, draft) => void drafts.set(key, draft),
    remove: (key) => void drafts.delete(key),
  }
}

export const LegDraftsContext = createContext<LegDrafts>(createLegDrafts())
