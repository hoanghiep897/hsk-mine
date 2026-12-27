import 'fake-indexeddb/auto'
import { afterEach, describe, expect, test, vi } from 'vitest'
import { DEFAULT_SETTINGS } from '../core/progress/backup'
import { answerCard, createCards } from '../core/srs/scheduler'
import { createAudioProvider } from './audio/audioProvider'
import { createFilePlayer } from './audio/filePlayer'
import { chooseVoice, createSpeechEngine, isMainlandMandarin } from './audio/speechEngine'
import type { FilePlayer, PlayResult, SpeechEngine } from './audio/types'
import { createRecognizer } from './recognition/recognizer'
import { createRecorder, micFailureOf } from './recorder/recorder'
import { createProgressStore } from './storage/progressStore'

const ENDED: PlayResult = { status: 'ended' }

afterEach(() => {
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

describe('AudioProvider', () => {
  const setup = (fileResult: PlayResult = ENDED) => {
    const files = { play: vi.fn<FilePlayer['play']>().mockResolvedValue(fileResult), stop: vi.fn() }
    const speech = {
      speak: vi.fn<SpeechEngine['speak']>().mockResolvedValue(ENDED), stop: vi.fn(), hasVietnamese: () => false, speakVietnamese: vi.fn<SpeechEngine['speakVietnamese']>(), voiceStatus: vi.fn<SpeechEngine['voiceStatus']>(),
    }
    return { files, speech, provider: createAudioProvider(files, speech, '/') }
  }
  const withFile = { hanzi: '你好', audio: { normal: 'audio/a.mp3', slow: null } }
  const noFile = { hanzi: '你好', audio: { normal: null, slow: null } }

  test('có file thì không dùng giọng máy; thiếu bản chậm thì giảm tốc bản thường', async () => {
    const { files, speech, provider } = setup()
    await provider.play(withFile, 'slow')
    expect(files.play).toHaveBeenCalledWith('/audio/a.mp3', 0.7)
    expect(speech.speak).not.toHaveBeenCalled()
  })
  test('không có file thì dùng giọng máy', async () => {
    const { files, speech, provider } = setup()
    await provider.play(noFile, 'slow')
    expect(files.play).not.toHaveBeenCalled()
    expect(speech.speak).toHaveBeenCalledWith('你好', 'slow', { pace: 1 })
  })
  test('file hỏng thì chuyển sang giọng máy, bị dừng thì không', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const broken = setup({ status: 'failed', reason: 'failed' })
    await broken.provider.play(withFile, 'normal')
    expect(broken.speech.speak).toHaveBeenCalledOnce()
    const stopped = setup({ status: 'stopped' })
    await stopped.provider.play(withFile, 'normal')
    expect(stopped.speech.speak).not.toHaveBeenCalled()
  })
})

describe('chọn giọng', () => {
  test.each([['zh-CN', true], ['zh_CN', true], ['cmn-Hans-CN', true], ['zh-TW', false], ['zh-HK', false], ['yue-CN', false], ['en-US', false], ['vi-VN', false]])(
    '%s: %s', (lang, expected) => expect(isMainlandMandarin(lang)).toBe(expected),
  )
  test('bỏ qua giọng hiệu ứng khi có giọng thường', () => {
    const voices = [{ name: 'Eddy (Chinese)', lang: 'zh-CN' }, { name: 'Tingting', lang: 'zh-CN' }, { name: 'Meijia', lang: 'zh-TW' }]
    expect(chooseVoice(voices)?.name).toBe('Tingting')
    expect(chooseVoice([voices[2]])).toBeNull()
  })
  test('không có giọng zh-CN thì báo thiếu và không đọc', async () => {
    vi.useFakeTimers()
    const speak = vi.fn()
    const synth = { getVoices: () => [{ name: 'Linh', lang: 'vi-VN' }], speak, cancel: vi.fn() } as unknown as SpeechSynthesis
    const result = createSpeechEngine(synth).speak('你好', 'normal')
    await vi.advanceTimersByTimeAsync(3000)
    expect(await result).toEqual({ status: 'failed', reason: 'no-voice' })
    expect(speak).not.toHaveBeenCalled()
  })
})

describe('micro', () => {
  const named = (name: string) => Object.assign(new Error(name), { name })
  test.each([['NotAllowedError', 'denied'], ['NotFoundError', 'no-mic'], ['NotReadableError', 'busy'], ['Khac', 'failed']])(
    '%s thành %s', (name, reason) => expect(micFailureOf(named(name))).toBe(reason),
  )
  test('trang không HTTPS thì báo insecure', async () => {
    vi.stubGlobal('isSecureContext', false)
    expect(await createRecorder().start()).toEqual({ ok: false, reason: 'insecure' })
  })
  test('trình duyệt không có MediaRecorder thì báo unsupported', () => {
    vi.stubGlobal('isSecureContext', true)
    vi.stubGlobal('navigator', {})
    expect(createRecorder().unavailableReason()).toBe('unsupported')
  })
  test('từ chối quyền thì báo denied', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined)
    vi.stubGlobal('isSecureContext', true)
    vi.stubGlobal('MediaRecorder', class {})
    vi.stubGlobal('navigator', { mediaDevices: { getUserMedia: () => Promise.reject(named('NotAllowedError')) } })
    expect(await createRecorder().start()).toEqual({ ok: false, reason: 'denied' })
  })
})

describe('nhận giọng nói', () => {
  const stubRecognition = (onStart: (self: Record<string, (event?: unknown) => void>) => void) => {
    vi.stubGlobal('isSecureContext', true)
    vi.stubGlobal('webkitSpeechRecognition', class {
      start() { onStart(this as never) }
      stop() {}
      abort() {}
    })
  }
  test('không hỗ trợ', async () => {
    expect(createRecognizer().isSupported()).toBe(false)
    expect(await createRecognizer().listen().result).toEqual({ ok: false, reason: 'unsupported' })
  })
  test('trả về các phương án', async () => {
    stubRecognition((self) => queueMicrotask(() => self.onresult({ results: [[{ transcript: '你好' }, { transcript: '你' }]] })))
    expect(await createRecognizer().listen().result).toEqual({ ok: true, alternatives: ['你好', '你'] })
  })
  test.each([['not-allowed', 'denied'], ['network', 'network'], ['no-speech', 'no-speech']])('%s thành %s', async (error, reason) => {
    stubRecognition((self) => queueMicrotask(() => self.onerror({ error })))
    expect(await createRecognizer().listen().result).toEqual({ ok: false, reason })
  })
})

describe('ProgressStore', () => {
  const now = new Date('2026-01-01T00:00:00.000Z')
  test('lưu rồi đọc lại; thêm thẻ trùng không xóa lịch ôn', async () => {
    const store = await createProgressStore('t1')
    const cards = createCards(['p'], now)
    await store.addCards(cards)
    const reviewed = answerCard(cards[0], 'de', now)
    await store.saveCard(reviewed)
    await store.addCards(cards)
    await store.addDay('2026-01-01')
    await store.addDay('2026-01-01')
    const data = await store.load()
    expect(data.cards.find((card) => card.id === reviewed.id)).toEqual(reviewed)
    expect(data.days).toEqual(['2026-01-01'])
    expect(data.settings).toEqual(DEFAULT_SETTINGS)
  })
  test.each(['UnknownError', 'InvalidStateError'])('máy cắt kết nối lúc app nằm nền (%s) thì nối lại và vẫn lưu được', async (name) => {
    const store = await createProgressStore(`mat-noi-${name}`)
    await store.addDay('2026-01-01')
    const transaction = vi.spyOn(IDBDatabase.prototype, 'transaction')
    const lose = () => {
      throw new DOMException('Connection to Indexed Database server lost', name)
    }
    transaction.mockImplementationOnce(lose).mockImplementationOnce(lose)
    await Promise.all([store.addDay('2026-01-02'), store.addCards(createCards(['p'], now))])
    transaction.mockRestore()
    const data = await store.load()
    expect(data.days).toEqual(['2026-01-01', '2026-01-02'])
    expect(data.cards).toHaveLength(2)
  })
  test('hết bộ nhớ thì báo lỗi, không thử lại vô ích', async () => {
    const store = await createProgressStore('day')
    const transaction = vi.spyOn(IDBDatabase.prototype, 'transaction').mockImplementation(() => {
      throw new DOMException('đầy', 'QuotaExceededError')
    })
    await expect(store.addDay('2026-01-01')).rejects.toThrow('đầy')
    expect(transaction).toHaveBeenCalledTimes(1)
    transaction.mockRestore()
  })
  test('replaceAll thay hết dữ liệu cũ', async () => {
    const store = await createProgressStore('t2')
    await store.addCards(createCards(['cu'], now))
    const next = {
      cards: createCards(['moi'], now), lessons: [{ lessonId: 'x', done: ['hoc' as const] }], days: ['2026-01-02'],
      settings: { theme: 'dark' as const, showHanzi: false, sounds: false, vibration: false, pace: 'cham' as const, goal: '45' as const, nonstop: 'noi' as const, readsMeaning: false, bestSprint: 7, savedDays: 3, isInstallHidden: true, pinned: ['x'], endings: ['mac-ca/sau-muoi'], passedStages: ['nen-tang'], about: { ho: '阮' }, said: { 'toi-la-老师': 'vap' as const }, calls: ['song-yeu'], lastCallDay: '2026-01-05', heard: ['chao-hoi'], today: { day: '2026-01-05', done: ['chang' as const] } },
    }
    await store.replaceAll(next)
    expect(await store.load()).toEqual(next)
  })
})

describe('đọc bằng giọng máy', () => {
  type FakeUtterance = { text: string; voice?: { name: string }; lang?: string; rate: number; pitch: number; onstart?: () => void; onend?: () => void; onerror?: (event: { error: string }) => void }
  const readAloud = (utterance: FakeUtterance) => {
    utterance.onstart?.()
    queueMicrotask(() => utterance.onend?.())
  }
  const setup = (onSpeak: (utterance: FakeUtterance) => void) => {
    vi.stubGlobal('SpeechSynthesisUtterance', class { rate = 1; constructor(readonly text: string) {} })
    const synth = {
      getVoices: () => [{ name: 'Tingting', lang: 'zh-CN' }], speak: vi.fn(onSpeak), cancel: vi.fn(),
    }
    return { synth, engine: createSpeechEngine(synth as unknown as SpeechSynthesis) }
  }
  test('đọc xong thì báo ended, bản chậm đọc chậm hơn', async () => {
    const { synth, engine } = setup(readAloud)
    expect(await engine.speak('你好', 'normal')).toEqual(ENDED)
    await engine.speak('你好', 'slow')
    const [normal, slow] = synth.speak.mock.calls.map(([utterance]) => utterance.rate)
    expect(slow).toBeLessThan(normal)
    expect(await engine.voiceStatus()).toEqual({ status: 'ready', name: 'Tingting' })
  })
  test('vừa mở app đã hỏi danh sách giọng, để Android nạp sẵn', () => {
    const getVoices = vi.fn(() => [])
    createSpeechEngine({ getVoices } as unknown as SpeechSynthesis, undefined)
    expect(getVoices).toHaveBeenCalledOnce()
  })
  test('nghĩa đọc bằng giọng Việt, không có giọng Việt thì thôi chứ không mượn giọng Trung', async () => {
    const { synth, engine } = setup(readAloud)
    expect(engine.hasVietnamese()).toBe(false)
    expect(await engine.speakVietnamese('Xin chào')).toEqual({ status: 'failed', reason: 'no-voice' })
    expect(synth.speak).not.toHaveBeenCalled()
    synth.getVoices = () => [{ name: 'Tingting', lang: 'zh-CN' }, { name: 'Linh', lang: 'vi_VN' }]
    expect(engine.hasVietnamese()).toBe(true)
    expect(await engine.speakVietnamese('Xin chào')).toEqual(ENDED)
    expect(synth.speak.mock.lastCall?.[0]).toMatchObject({ text: 'Xin chào', voice: { name: 'Linh' }, lang: 'vi_VN' })
  })
  test('tốc độ trong Cài đặt chỉ đổi bản thường, giọng cao thấp theo nhân vật', async () => {
    const { synth, engine } = setup(readAloud)
    await engine.speak('你好', 'normal')
    await engine.speak('你好', 'normal', { pace: 0.8, pitch: 0.75 })
    await engine.speak('你好', 'slow')
    await engine.speak('你好', 'slow', { pace: 0.8 })
    const [normal, gentle, slow, slowAgain] = synth.speak.mock.calls.map(([utterance]) => utterance)
    expect(gentle.rate).toBeCloseTo(normal.rate * 0.8)
    expect(slowAgain.rate).toBe(slow.rate)
    expect(slow.rate).toBeLessThan(gentle.rate)
    expect([normal.pitch, gentle.pitch]).toEqual([1, 0.75])
  })
  test('gọi stop hoặc câu mới thì câu cũ báo stopped', async () => {
    const { synth, engine } = setup(() => undefined)
    const first = engine.speak('一', 'normal')
    const second = engine.speak('二', 'normal')
    expect(await first).toEqual({ status: 'stopped' })
    engine.stop()
    expect(await second).toEqual({ status: 'stopped' })
    expect(synth.speak).toHaveBeenCalledTimes(1)
  })
  test('hủy câu chưa bắt đầu thì hủy lại lần nữa rồi mới đọc câu sau, để Chrome không kẹt', async () => {
    vi.useFakeTimers()
    const { synth, engine } = setup((utterance) => {
      if (utterance.text === '二') readAloud(utterance)
    })
    void engine.speak('一', 'normal')
    const second = engine.speak('二', 'normal')
    expect(synth.speak).toHaveBeenCalledTimes(1)
    await vi.advanceTimersByTimeAsync(100)
    expect(await second).toEqual(ENDED)
    expect(synth.cancel).toHaveBeenCalledTimes(2)
    expect(synth.cancel.mock.invocationCallOrder[1]).toBeLessThan(synth.speak.mock.invocationCallOrder[1])
  })
  test('hủy câu đang đọc thì đọc câu sau ngay, vì iOS cần đọc trong lượt bấm', () => {
    const { synth, engine } = setup((utterance) => utterance.onstart?.())
    void engine.speak('一', 'normal')
    void engine.speak('二', 'normal')
    expect(synth.speak).toHaveBeenCalledTimes(2)
  })
  test('trang chưa được chạm lần nào thì báo blocked ngay, không gọi giọng đọc', async () => {
    vi.stubGlobal('navigator', { userActivation: { hasBeenActive: false } })
    const { synth, engine } = setup(() => undefined)
    expect(await engine.speak('你好', 'normal')).toEqual({ status: 'failed', reason: 'blocked' })
    expect(synth.speak).not.toHaveBeenCalled()
  })
  test('trình duyệt chặn tự phát thì báo blocked', async () => {
    const { engine } = setup((utterance) => queueMicrotask(() => utterance.onerror?.({ error: 'not-allowed' })))
    expect(await engine.speak('你好', 'normal')).toEqual({ status: 'failed', reason: 'blocked' })
  })
  test('trình duyệt không bao giờ báo xong thì tự thoát', async () => {
    vi.useFakeTimers()
    const { engine } = setup(() => undefined)
    const result = engine.speak('你好', 'normal')
    await vi.advanceTimersByTimeAsync(20_000)
    expect(await result).toEqual({ status: 'failed', reason: 'failed' })
  })
})

describe('phát file', () => {
  const stubAudio = (play: () => Promise<void>) => {
    const listeners = new Map<string, () => void>()
    const element = {
      addEventListener: (name: string, run: () => void) => listeners.set(name, run), play, pause: vi.fn(), playbackRate: 1,
    }
    vi.stubGlobal('Audio', function () { return element })
    return { element, emit: (name: string) => listeners.get(name)?.() }
  }
  test('phát hết, dừng giữa chừng và file lỗi', async () => {
    const { element, emit } = stubAudio(() => Promise.resolve())
    const player = createFilePlayer()
    const done = player.play('a.mp3', 0.7)
    expect(element.playbackRate).toBe(0.7)
    emit('ended')
    expect(await done).toEqual(ENDED)
    const stopped = player.play('a.mp3', 1)
    player.stop()
    expect(await stopped).toEqual({ status: 'stopped' })
    const broken = player.play('a.mp3', 1)
    emit('error')
    expect(await broken).toEqual({ status: 'failed', reason: 'failed' })
  })
  test('bị chặn tự phát thì báo blocked', async () => {
    stubAudio(() => Promise.reject(new DOMException('x', 'NotAllowedError')))
    expect(await createFilePlayer().play('a.mp3', 1)).toEqual({ status: 'failed', reason: 'blocked' })
  })
})

test('ghi âm xong thì trả về âm thanh và tắt micro', async () => {
  const track = { stop: vi.fn() }
  class FakeRecorder {
    static isTypeSupported = (type: string) => type === 'audio/mp4'
    state = 'inactive'
    mimeType: string
    ondataavailable?: (event: { data: Blob }) => void
    onstop?: () => void
    constructor(_stream: unknown, options: { mimeType: string }) { this.mimeType = options.mimeType }
    start() { this.state = 'recording' }
    stop() {
      this.state = 'inactive'
      this.ondataavailable?.({ data: new Blob(['abc']) })
      this.onstop?.()
    }
  }
  vi.stubGlobal('isSecureContext', true)
  vi.stubGlobal('MediaRecorder', FakeRecorder)
  vi.stubGlobal('navigator', { mediaDevices: { getUserMedia: () => Promise.resolve({ getTracks: () => [track] }) } })
  const started = await createRecorder().start()
  if (!started.ok) throw new Error('phải ghi được')
  started.recording.stop()
  const blob = await started.recording.result
  expect([blob.type, blob.size]).toEqual(['audio/mp4', 3])
  expect(track.stop).toHaveBeenCalledOnce()
})
