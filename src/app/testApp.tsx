import { cleanup, render } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, vi } from 'vitest'
import { DEFAULT_SETTINGS, type Snapshot } from '../core/progress/backup'
import type { AudioProvider } from '../platform/audio/types'
import { App } from './App'
import { LearnerProvider } from './learner'
import { ServicesContext, type Services } from './services'

export const EMPTY: Snapshot = { cards: [], lessons: [], days: [], settings: DEFAULT_SETTINGS }

/** Giả lập các thứ jsdom thiếu. Gọi một lần ở đầu file test. */
export function setUpBrowser() {
  beforeEach(() => {
    localStorage.clear()
    vi.stubGlobal('scrollTo', () => Promise.resolve())
    vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener: () => undefined, removeEventListener: () => undefined }))
    // Chrome mới trả về Promise dù kiểu ghi là void. Lỡ đưa thẳng vào useEffect thì React sập, nên giả đúng như vậy.
    Element.prototype.scrollIntoView = () => Promise.resolve() as unknown as undefined
    HTMLDialogElement.prototype.showModal = function showModal() {
      this.open = true
    }
  })
  afterEach(() => {
    cleanup()
    vi.unstubAllGlobals()
    vi.useRealTimers()
  })
}

/** Mở app ở một địa chỉ, với thiết bị và kho dữ liệu giả. */
export function openApp(path: string, initial: Snapshot = EMPTY, overrides: Partial<Services> = {}) {
  location.hash = `#${path}`
  const play = vi.fn<AudioProvider['play']>().mockResolvedValue({ status: 'ended' })
  const playMeaning = vi.fn<AudioProvider['playMeaning']>().mockResolvedValue({ status: 'ended' })
  const ok = () => vi.fn().mockResolvedValue(undefined)
  const store = {
    load: vi.fn().mockResolvedValue(initial), saveCard: ok(), addCards: ok(), saveLesson: ok(), addDay: ok(), saveSettings: ok(), replaceAll: ok(),
  }
  const keepOn = vi.fn(() => () => undefined)
  const effects = { play: vi.fn() }
  const haptics = { isSupported: () => true, play: vi.fn() }
  const services: Services = {
    audio: { play, playMeaning, playUrl: vi.fn<AudioProvider['playUrl']>().mockResolvedValue({ status: 'ended' }), stop: vi.fn() },
    speech: { voiceStatus: () => Promise.resolve({ status: 'ready', name: 'Tingting' }), hasVietnamese: () => true },
    recorder: { unavailableReason: () => null, start: () => Promise.resolve({ ok: false, reason: 'denied' }) },
    voice: { decode: () => Promise.resolve(null) },
    recognizer: { isSupported: () => false, listen: vi.fn() },
    effects,
    haptics,
    screen: { keepOn },
    device: 'android',
    install: { way: () => 'khac', subscribe: () => () => undefined, install: () => Promise.resolve() },
    files: { save: () => Promise.resolve(true) },
    diary: { list: () => Promise.resolve([]), keep: () => Promise.resolve(null), clear: () => Promise.resolve(true) },
    clock: { read: () => ({}) },
    ...overrides,
  }
  render(
    <ServicesContext value={services}>
      <LearnerProvider initial={initial} store={store}>
        <App />
      </LearnerProvider>
    </ServicesContext>,
  )
  return { user: userEvent.setup(), play, playMeaning, store, effects, haptics, keepOn }
}
