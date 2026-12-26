// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { deviceKind, isAppleMobile } from './device'
import { createFileSaver } from './files/fileSaver'
import { createInstaller } from './install/installer'

const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 19_0 like Mac OS X)'
const MAC = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)'
const ANDROID = 'Mozilla/5.0 (Linux; Android 16; Pixel 9)'
const useDevice = (userAgent: string, more: object = {}) => vi.stubGlobal('navigator', { userAgent, maxTouchPoints: 0, ...more })
const setStandalone = (matches: boolean) => vi.stubGlobal('matchMedia', () => ({ matches }))

beforeEach(() => setStandalone(false))
afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

test('nhận ra iPhone và iPad, không nhầm với máy Mac', () => {
  expect(isAppleMobile({ userAgent: IPHONE, maxTouchPoints: 5 })).toBe(true)
  expect(isAppleMobile({ userAgent: MAC, maxTouchPoints: 5 })).toBe(true)
  expect(isAppleMobile({ userAgent: MAC, maxTouchPoints: 0 })).toBe(false)
})

test('nhận ra loại máy để đưa đúng hướng dẫn', () => {
  const kinds = [IPHONE, ANDROID, MAC, 'Mozilla/5.0 (Windows NT 10.0)', 'Mozilla/5.0 (X11; Linux)']
  expect(kinds.map((userAgent) => deviceKind({ userAgent, maxTouchPoints: 0 }))).toEqual(['iphone', 'android', 'mac', 'windows', 'khac'])
})

describe('cài app', () => {
  test.each([[IPHONE, 'iphone'], [ANDROID, 'android'], [MAC, 'khac'], [`${IPHONE} Zalo iOS/600`, 'trong-app'], [`${ANDROID} [FB_IAB/FB4A;FBAV/500]`, 'trong-app']])('%s: %s', (userAgent, way) => {
    useDevice(userAgent)
    expect(createInstaller().way()).toBe(way)
  })
  test('đang chạy như app thì không mời cài nữa', () => {
    useDevice(ANDROID)
    setStandalone(true)
    expect(createInstaller().way()).toBe('da-cai')
  })
  test('trình duyệt mời cài thì có nút, bấm một lần là hết lời mời', async () => {
    useDevice(ANDROID)
    const installer = createInstaller()
    const onChange = vi.fn()
    installer.subscribe(onChange)
    const prompt = vi.fn().mockResolvedValue(undefined)
    dispatchEvent(Object.assign(new Event('beforeinstallprompt'), { prompt }))
    expect(installer.way()).toBe('nut')
    await installer.install()
    await installer.install()
    expect(prompt).toHaveBeenCalledTimes(1)
    expect(installer.way()).toBe('android')
    dispatchEvent(new Event('appinstalled'))
    expect(installer.way()).toBe('da-cai')
    expect(onChange).toHaveBeenCalledTimes(3)
  })
})

describe('lưu file', () => {
  const file = new File(['{}'], 'a.json')
  const setup = () => {
    vi.stubGlobal('URL', Object.assign(URL, { createObjectURL: vi.fn(() => 'blob:x'), revokeObjectURL: vi.fn() }))
    return vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => undefined)
  }
  test('iPhone mở bảng chia sẻ, không tải xuống', async () => {
    const click = setup()
    const share = vi.fn().mockResolvedValue(undefined)
    useDevice(IPHONE, { canShare: () => true, share })
    expect(await createFileSaver().save(file)).toBe(true)
    expect(share).toHaveBeenCalledWith({ files: [file] })
    expect(click).not.toHaveBeenCalled()
  })
  test('đóng bảng chia sẻ thì tính là chưa lưu', async () => {
    const click = setup()
    useDevice(IPHONE, { canShare: () => true, share: () => Promise.reject(new DOMException('', 'AbortError')) })
    expect(await createFileSaver().save(file)).toBe(false)
    expect(click).not.toHaveBeenCalled()
  })
  test('bảng chia sẻ lỗi, hoặc máy khác, thì tải xuống', async () => {
    const click = setup()
    vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    useDevice(IPHONE, { canShare: () => true, share: () => Promise.reject(new Error('hỏng')) })
    expect(await createFileSaver().save(file)).toBe(true)
    useDevice(MAC, { canShare: () => true, share: vi.fn() })
    expect(await createFileSaver().save(file)).toBe(true)
    expect(click).toHaveBeenCalledTimes(2)
  })
})
