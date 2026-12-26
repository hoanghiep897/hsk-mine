import { afterEach, expect, test, vi } from 'vitest'
import { createSoundEffects } from './sfx'

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

function stubAudioContext() {
  const start = vi.fn()
  const created = vi.fn()
  class FakeAudioContext {
    currentTime = 0
    state = 'running'
    destination = {}
    constructor() {
      created()
    }
    createOscillator() {
      return { frequency: { value: 0 }, type: '', connect: (node: unknown) => node, start, stop: vi.fn() }
    }
    createGain() {
      const gain = { setValueAtTime: vi.fn(), linearRampToValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn() }
      return { gain, connect: (node: unknown) => node }
    }
  }
  vi.stubGlobal('AudioContext', FakeAudioContext)
  return { start, created }
}

test('phát đủ nốt và dùng lại một AudioContext', () => {
  const { start, created } = stubAudioContext()
  const effects = createSoundEffects()
  effects.play('dung')
  effects.play('xong')
  expect(start).toHaveBeenCalledTimes(6)
  expect(created).toHaveBeenCalledTimes(1)
})

test('máy không có AudioContext thì bỏ qua', () => {
  vi.stubGlobal('AudioContext', undefined)
  expect(() => createSoundEffects().play('sai')).not.toThrow()
})

test('AudioContext bị lỗi thì chỉ ghi cảnh báo', () => {
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
  vi.stubGlobal('AudioContext', class {
    constructor() {
      throw new Error('hỏng')
    }
  })
  expect(() => createSoundEffects().play('dung')).not.toThrow()
  expect(warn).toHaveBeenCalledOnce()
})
