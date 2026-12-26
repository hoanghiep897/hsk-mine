// @vitest-environment jsdom
import { act, cleanup, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { useCountdown } from './useCountdown'

beforeEach(() => void vi.useFakeTimers())
afterEach(() => {
  cleanup()
  vi.useRealTimers()
  vi.restoreAllMocks()
})

const pass = (milliseconds: number) => act(() => vi.advanceTimersByTime(milliseconds))
const setVisible = (state: DocumentVisibilityState) => {
  vi.spyOn(document, 'visibilityState', 'get').mockReturnValue(state)
  act(() => void document.dispatchEvent(new Event('visibilitychange')))
}

test('đếm ngược tới 0 rồi thôi', () => {
  const { result } = renderHook(() => useCountdown(3))
  pass(1000)
  expect(result.current).toBe(2)
  pass(5000)
  expect(result.current).toBe(0)
})

test('rời app thì đồng hồ dừng, kể cả khi máy ngưng bộ đếm', () => {
  const { result } = renderHook(() => useCountdown(60))
  pass(10_000)
  setVisible('hidden')
  pass(5000)
  // Máy ngưng app hẳn 30 giây: thời gian trôi mà bộ đếm không chạy.
  vi.setSystemTime(Date.now() + 30_000)
  setVisible('visible')
  expect(result.current).toBe(50)
  pass(1000)
  expect(result.current).toBe(49)
})

test('đang tạm dừng thì không trừ giờ, bỏ tạm dừng thì chạy tiếp', () => {
  const { result, rerender } = renderHook(({ isPaused }) => useCountdown(60, isPaused), { initialProps: { isPaused: false } })
  pass(10_000)
  rerender({ isPaused: true })
  pass(20_000)
  expect(result.current).toBe(50)
  rerender({ isPaused: false })
  pass(5000)
  expect(result.current).toBe(45)
})
