import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import type { AudioProvider } from '../audio/types'
import { createStudyClock, MAX_GAP_MS, withStudyClock } from './studyClock'

const memoryStore = () => {
  const items = new Map<string, string>()
  return { getItem: (key: string) => items.get(key) ?? null, setItem: (key: string, value: string) => void items.set(key, value) }
}

const start = new Date(2026, 0, 7, 9)
const setUp = () => {
  const page = Object.assign(new EventTarget(), { visibilityState: 'visible' as DocumentVisibilityState })
  const clock = createStudyClock(page as unknown as Document, memoryStore())
  const show = (state: DocumentVisibilityState) => {
    page.visibilityState = state
    page.dispatchEvent(new Event('visibilitychange'))
  }
  return { clock, show, tap: () => page.dispatchEvent(new Event('pointerdown')), total: () => clock.read()['2026-01-07'] ?? 0 }
}

beforeEach(() => void vi.useFakeTimers({ now: start }))
afterEach(() => vi.useRealTimers())

test('đếm quãng giữa hai lần chạm, để máy không thì chỉ tính tối đa một phút', () => {
  const { tap, total } = setUp()
  tap()
  expect(total()).toBe(0)
  vi.advanceTimersByTime(20_000)
  tap()
  expect(total()).toBe(20_000)
  vi.advanceTimersByTime(3 * 3_600_000)
  tap()
  expect(total()).toBe(20_000 + MAX_GAP_MS)
})

test('rời app thì chốt lại, quãng vắng mặt không tính', () => {
  const { tap, show, total } = setUp()
  tap()
  vi.advanceTimersByTime(10_000)
  show('hidden')
  vi.advanceTimersByTime(30_000)
  show('visible')
  vi.advanceTimersByTime(5_000)
  tap()
  expect(total()).toBe(15_000)
})

test('nghe khi màn hình đã khóa vẫn tính, đồng hồ chỉnh lùi thì không trừ', async () => {
  const { clock, show, total } = setUp()
  const wait = () => new Promise<{ status: 'ended' }>((resolve) => setTimeout(() => resolve({ status: 'ended' }), 4_000))
  const audio = withStudyClock({ play: wait, playMeaning: wait, playUrl: wait, stop: vi.fn() } as unknown as AudioProvider, clock)
  show('hidden')
  const playing = audio.playUrl('blob:x')
  await vi.advanceTimersByTimeAsync(4_000)
  expect(await playing).toEqual({ status: 'ended' })
  expect(total()).toBe(4_000)
  vi.setSystemTime(new Date(2026, 0, 7, 8))
  clock.touch()
  expect(total()).toBe(4_000)
})

test('máy không cho lưu thì học bình thường, chỉ báo một lần', () => {
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
  const broken = { getItem: () => null, setItem: () => { throw new DOMException('đầy', 'QuotaExceededError') } }
  const clock = createStudyClock(new EventTarget() as unknown as Document, broken)
  for (let count = 0; count < 3; count++) {
    clock.touch()
    vi.advanceTimersByTime(1_000)
  }
  expect(clock.read()).toEqual({})
  expect(warn).toHaveBeenCalledOnce()
  warn.mockRestore()
})
