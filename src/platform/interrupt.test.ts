import { afterEach, describe, expect, test, vi } from 'vitest'
import { createSpeechEngine } from './audio/speechEngine'
import { createHaptics } from './haptics/haptics'
import { createFilePlayer } from './audio/filePlayer'
import { createSoundEffects } from './sfx/sfx'
import { createRecorder } from './recorder/recorder'
import { checkWhenReturning } from './update/updateCheck'

afterEach(() => {
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

/** Trang giả: gọi show/hide như khi người dùng chuyển app. */
function createPage() {
  const target = new EventTarget()
  const page = Object.assign(target, { visibilityState: 'visible' as DocumentVisibilityState })
  const setState = (state: DocumentVisibilityState) => {
    page.visibilityState = state
    page.dispatchEvent(new Event('visibilitychange'))
  }
  return { page: page as unknown as Document, hide: () => setState('hidden'), show: () => setState('visible') }
}

describe('chuyển sang app khác lúc đang đọc', () => {
  const setup = (state: { speaking: boolean; paused: boolean }) => {
    vi.stubGlobal('SpeechSynthesisUtterance', class { onstart?: () => void; constructor(readonly text: string) {} })
    const synth = {
      ...state, getVoices: () => [{ name: 'Tingting', lang: 'zh-CN' }], cancel: vi.fn(), resume: vi.fn(),
      speak: (utterance: { onstart?: () => void }) => utterance.onstart?.(),
    }
    const { page, hide, show } = createPage()
    return { synth, hide, show, engine: createSpeechEngine(synth as unknown as SpeechSynthesis, page) }
  }
  test('máy đã ngắt giọng thì báo dừng, không kẹt', async () => {
    const { engine, hide, show } = setup({ speaking: false, paused: false })
    const result = engine.speak('你好', 'normal')
    hide()
    show()
    expect(await result).toEqual({ status: 'stopped' })
  })
  test('máy chỉ tạm dừng thì đọc tiếp', () => {
    const { engine, synth, hide, show } = setup({ speaking: true, paused: true })
    void engine.speak('你好', 'normal')
    hide()
    show()
    expect(synth.resume).toHaveBeenCalledTimes(1)
    engine.stop()
  })
})

test('rời app lúc đang ghi âm thì thôi ghi và tắt micro', async () => {
  const { page, hide } = createPage()
  const stopTrack = vi.fn()
  vi.stubGlobal('document', page)
  vi.stubGlobal('isSecureContext', true)
  vi.stubGlobal('navigator', { mediaDevices: { getUserMedia: () => Promise.resolve({ getTracks: () => [{ stop: stopTrack }] }) } })
  vi.stubGlobal('MediaRecorder', class {
    static isTypeSupported = () => true
    state = 'inactive'
    mimeType = 'audio/webm'
    onstop?: () => void
    start() { this.state = 'recording' }
    stop() { this.state = 'inactive'; this.onstop?.() }
  })
  const started = await createRecorder().start()
  if (!started.ok) throw new Error('phải ghi được')
  hide()
  expect(await started.recording.result).toBeInstanceOf(Blob)
  expect(stopTrack).toHaveBeenCalledTimes(1)
})

test('ghi một câu tự dừng sau 15 giây, ghi cả bài thì được 90 giây', async () => {
  vi.useFakeTimers()
  vi.stubGlobal('document', createPage().page)
  vi.stubGlobal('isSecureContext', true)
  vi.stubGlobal('navigator', { mediaDevices: { getUserMedia: () => Promise.resolve({ getTracks: () => [] }) } })
  const stopped = vi.fn()
  vi.stubGlobal('MediaRecorder', class {
    static isTypeSupported = () => true
    state = 'inactive'
    mimeType = 'audio/webm'
    onstop?: () => void
    start() { this.state = 'recording' }
    stop() { this.state = 'inactive'; stopped(); this.onstop?.() }
  })
  await createRecorder().start(undefined, 'cau')
  await createRecorder().start(undefined, 'bai')
  await vi.advanceTimersByTimeAsync(15_000)
  expect(stopped).toHaveBeenCalledTimes(1)
  await vi.advanceTimersByTimeAsync(75_000)
  expect(stopped).toHaveBeenCalledTimes(2)
  vi.useRealTimers()
})

describe('rung', () => {
  test('điện thoại Android rung khác nhau khi đúng và sai', () => {
    const vibrate = vi.fn()
    vi.stubGlobal('navigator', { vibrate, maxTouchPoints: 5 })
    const haptics = createHaptics()
    haptics.play('dung')
    haptics.play('sai')
    expect(vibrate.mock.calls[0]).not.toEqual(vibrate.mock.calls[1])
  })
  test('iPhone và máy tính không có rung thì bỏ qua', () => {
    vi.stubGlobal('navigator', { maxTouchPoints: 5 })
    expect(createHaptics().isSupported()).toBe(false)
    expect(() => createHaptics().play('sai')).not.toThrow()
  })
})

test('quay lại app sau hơn một giờ thì tìm bản mới, mất mạng cũng không sao', () => {
  vi.useFakeTimers()
  vi.spyOn(console, 'warn').mockImplementation(() => undefined)
  const { page, hide, show } = createPage()
  const update = vi.fn().mockRejectedValue(new Error('mất mạng'))
  checkWhenReturning({ update }, page)
  hide()
  show()
  expect(update).not.toHaveBeenCalled()
  vi.advanceTimersByTime(61 * 60 * 1000)
  hide()
  show()
  hide()
  show()
  expect(update).toHaveBeenCalledTimes(1)
})

test('cuộc gọi ngắt file giọng đọc thì coi như đã dừng, tự dừng rồi phát câu khác thì không bị nhầm', async () => {
  const listeners = new Map<string, () => void>()
  const element = {
    paused: true,
    ended: false,
    addEventListener: (name: string, listener: () => void) => listeners.set(name, listener),
    play: () => {
      element.paused = false
      return Promise.resolve()
    },
    pause: () => void (element.paused = true),
  }
  vi.stubGlobal('Audio', function Audio() {
    return element
  })
  const player = createFilePlayer()
  const first = player.play('a.mp3', 1)
  player.stop()
  const second = player.play('b.mp3', 1)
  const onDone = vi.fn()
  void second.then(onDone)
  // Sự kiện của lần dừng trước tới muộn, lúc câu mới đang phát.
  listeners.get('pause')?.()
  await expect(first).resolves.toEqual({ status: 'stopped' })
  expect(onDone).not.toHaveBeenCalled()
  element.paused = true
  listeners.get('pause')?.()
  await expect(second).resolves.toEqual({ status: 'stopped' })
}, 1000)

test('iPhone ngắt âm báo khi có cuộc gọi thì lần trả lời sau bật lại', () => {
  const resume = vi.fn().mockResolvedValue(undefined)
  const node = { frequency: {}, gain: { setValueAtTime: vi.fn(), linearRampToValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn() }, connect: (next: unknown) => next, start: vi.fn(), stop: vi.fn() }
  vi.stubGlobal('AudioContext', function AudioContext() {
    return { state: 'interrupted', currentTime: 0, destination: {}, resume, createOscillator: () => node, createGain: () => node }
  })
  createSoundEffects().play('dung')
  expect(resume).toHaveBeenCalledTimes(1)
})
