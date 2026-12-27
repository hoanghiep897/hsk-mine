import { expect, test } from 'vitest'
import { createSpeechEndDetector, SILENCE_MS } from './speechEnd'

const TICK = 100
/** Trả về thời điểm báo đã nói xong, null là không báo. */
function endOf(levels: readonly number[]): number | null {
  const isOver = createSpeechEndDetector()
  const index = levels.findIndex((level) => isOver(level, TICK))
  return index < 0 ? null : (index + 1) * TICK
}
const hold = (level: number, ms: number) => Array.from({ length: ms / TICK }, () => level)

test('nói xong rồi im thì báo dừng', () => {
  expect(endOf([...hold(0.002, 1000), ...hold(0.1, 1500), ...hold(0.002, 3000)])).toBe(2500 + SILENCE_MS)
})

test('chưa nói gì thì cứ chờ', () => expect(endOf(hold(0.002, 14_000))).toBeNull())

test('ngập ngừng một giây giữa câu thì chưa dừng', () => {
  const levels = [...hold(0.002, 300), ...hold(0.1, 600), ...hold(0.002, 1000), ...hold(0.1, 600), ...hold(0.002, 1500)]
  expect(endOf(levels)).toBeNull()
})

test('chỗ ồn vẫn nhận ra lúc nói xong', () => {
  expect(endOf([...hold(0.03, 500), ...hold(0.2, 1500), ...hold(0.03, 2000)])).toBe(2000 + SILENCE_MS)
})

test('tiếng chạm máy không tính là đã nói', () => {
  expect(endOf([...hold(0.002, 300), 0.3, ...hold(0.002, 5000)])).toBeNull()
})

test('nói luôn từ nhịp đầu, chưa kịp đo tiếng ồn nền, vẫn dừng được', () => {
  expect(endOf([...hold(0.1, 1000), ...hold(0.002, 2000)])).toBe(1000 + SILENCE_MS)
})
