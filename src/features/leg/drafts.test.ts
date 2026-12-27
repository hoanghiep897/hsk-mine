import { expect, test, vi } from 'vitest'
import { findEpisode, lessons, toneSets } from '../../core/content/loadContent'
import { buildLeg } from '../../core/practice/leg'
import { parseDraft, serializeDraft, type LegDraft } from './drafts'

const lesson = lessons[0]
const now = new Date(2026, 5, 1)
const leg = findEpisode(lesson.id).legs[1]
const steps = buildLeg({ lesson, leg, known: lesson.phrases, toneSets })
const draft: LegDraft = {
  queue: steps.map((step) => ({ step, isRetry: false })), index: 3, missed: [lesson.phrases[0].id], missCount: 1,
}

test('lưu rồi đọc lại vẫn là đúng các đối tượng trong nội dung', () => {
  const restored = parseDraft(serializeDraft(draft, now), now)!
  expect(restored).toEqual(draft)
  const steps = restored.queue.map((item) => item.step)
  // Màn hỏi so sánh đáp án bằng ===, nên phải cùng một đối tượng chứ không chỉ giống nhau.
  for (const step of steps) if (step.kind === 'nghe' || step.kind === 'doan') expect(step.options).toContain(step.phrase)
  for (const step of steps) if (step.kind === 'thanh') expect(step.options).toContain(step.target)
  expect(steps.some((step) => step.kind === 'thanh')).toBe(true)
})

test('bỏ qua bản lưu quá cũ, hỏng, hoặc nhắc tới câu đã gỡ', () => {
  vi.spyOn(console, 'warn').mockImplementation(() => undefined)
  const text = serializeDraft(draft, now)
  expect(parseDraft(text, new Date(2026, 5, 9))).toBeUndefined()
  expect(parseDraft('{hỏng', now)).toBeUndefined()
  expect(parseDraft(text.replaceAll(`@${leg.phrases[0]}`, '@da-go'), now)).toBeUndefined()
  expect(parseDraft(serializeDraft({ ...draft, index: 999 }, now), now)).toBeUndefined()
  vi.restoreAllMocks()
})
