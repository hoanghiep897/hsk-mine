import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { createSpeechEngine } from './speechEngine'

type FakeUtterance = { text: string; onstart?: () => void; onend?: (() => void) | null; onerror?: (event: { error: string }) => void }

beforeEach(() => {
  vi.useFakeTimers()
  vi.stubGlobal('SpeechSynthesisUtterance', class { constructor(readonly text: string) {} })
})
afterEach(() => {
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

/** Bộ đọc giả. onSpeak quyết định máy phản ứng thế nào ở mỗi lần gọi. */
function setup(onSpeak: (utterance: FakeUtterance, call: number) => void) {
  const speak = vi.fn((utterance: FakeUtterance) => onSpeak(utterance, speak.mock.calls.length))
  // Safari báo 'canceled' cho câu gần nhất ngay trong lệnh hủy.
  const cancel = () => speak.mock.lastCall?.[0].onerror?.({ error: 'canceled' })
  const synth = { speaking: false, paused: false, getVoices: () => [{ name: 'Tingting', lang: 'zh-CN' }], cancel: vi.fn(cancel), speak }
  return { synth, engine: createSpeechEngine(synth as unknown as SpeechSynthesis, undefined) }
}
const readAloud = (utterance: FakeUtterance) => {
  utterance.onstart?.()
  setTimeout(() => utterance.onend?.(), 1500)
}

test('Safari báo xong ngay mà chưa hề đọc thì đọc lại câu đó', async () => {
  const { synth, engine } = setup((utterance, call) => (call === 1 ? utterance.onend?.() : readAloud(utterance)))
  const result = engine.speak('好的', 'normal')
  await vi.advanceTimersByTimeAsync(1000)
  expect(synth.speak).toHaveBeenCalledTimes(2)
  // Phải hủy lần đầu trước, nếu không người học nghe câu đó hai lần.
  expect(synth.cancel.mock.invocationCallOrder[0]).toBeLessThan(synth.speak.mock.invocationCallOrder[1])
  await vi.advanceTimersByTimeAsync(1000)
  expect(await result).toEqual({ status: 'ended' })
})

test('chỉ đọc lại một lần, không lặp mãi', async () => {
  const { synth, engine } = setup((utterance) => utterance.onend?.())
  const result = engine.speak('好的', 'normal')
  await vi.advanceTimersByTimeAsync(1000)
  expect(await result).toEqual({ status: 'ended' })
  expect(synth.speak).toHaveBeenCalledTimes(2)
})

test('bấm dừng trong lúc chờ đọc lại thì thôi hẳn', async () => {
  const { synth, engine } = setup((utterance) => utterance.onend?.())
  const result = engine.speak('好的', 'normal')
  await vi.advanceTimersByTimeAsync(10)
  engine.stop()
  await vi.advanceTimersByTimeAsync(1000)
  expect(await result).toEqual({ status: 'stopped' })
  expect(synth.speak).toHaveBeenCalledTimes(1)
})

test('máy không báo bắt đầu nhưng đọc xong thật thì không đọc lại', async () => {
  const { synth, engine } = setup((utterance) => void setTimeout(() => utterance.onend?.(), 900))
  const result = engine.speak('好的', 'normal')
  await vi.advanceTimersByTimeAsync(1000)
  expect(await result).toEqual({ status: 'ended' })
  expect(synth.speak).toHaveBeenCalledTimes(1)
})
