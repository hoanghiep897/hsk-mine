// @vitest-environment jsdom
import { act, cleanup, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, test, vi } from 'vitest'
import { lessons } from '../core/content/loadContent'
import { dayKey, PATH_PARTS } from '../core/progress/progress'
import type { Snapshot } from '../core/progress/backup'
import { createCards } from '../core/srs/scheduler'
import type { InstallWay } from '../platform/install/installer'
import { EMPTY, openApp, setUpBrowser } from './testApp'

setUpBrowser()

const button = (name: string | RegExp) => screen.getByRole('button', { name })
const link = (name: string | RegExp) => screen.getByRole('link', { name })
const has = (text: string | RegExp) => screen.queryByText(text) !== null
const today = dayKey(new Date())
const past = new Date(Date.now() - 86_400_000)
const oneCard = createCards([lessons[0].phrases[0].id], past).slice(0, 1)
const storyDone = lessons.map((lesson) => ({ lessonId: lesson.id, done: [...PATH_PARTS] }))
const daysAgo = (count: number) => dayKey(new Date(Date.now() - count * 86_400_000))

test('ôn xong thẻ thì việc ôn hôm nay được đánh dấu, đủ việc thì app bảo nghỉ', async () => {
  const { user, store } = openApp('/on-tap', { ...EMPTY, cards: oneCard, lessons: storyDone })
  await user.click(button('Xem đáp án'))
  await user.click(button(/^Dễ/))
  expect(store.saveSettings).toHaveBeenCalledWith(expect.objectContaining({ today: { day: today, done: ['on'] } }))
  // Lượt trả lời cuối và việc "đã ôn" lưu liền nhau, không được ghi đè lên nhau.
  expect(has(/Chưa có thẻ|Thẻ tiếp theo tới hạn/)).toBe(true)
  await user.click(link('Về trang chủ'))
  expect(has('Hôm nay vậy là đủ rồi!')).toBe(true)
  expect(has('1 ngày liền')).toBe(true)
})

test('chơi trò cũng tính là có học, và đạt mốc thì được chúc mừng', async () => {
  vi.useFakeTimers({ shouldAdvanceTime: true })
  const initial: Snapshot = {
    ...EMPTY,
    cards: createCards(lessons[0].phrases.slice(0, 7).map((phrase) => phrase.id), past),
    days: [daysAgo(2), daysAgo(1)],
  }
  const { store } = openApp('/thu-thach', initial)
  const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
  await user.click(button('Bắt đầu'))
  await act(() => vi.advanceTimersByTimeAsync(61_000))
  expect(store.addDay).toHaveBeenCalledWith(today)
  expect(has('Học 3 ngày liền')).toBe(true)
  await act(() => vi.advanceTimersByTimeAsync(5_000))
  expect(has('Học 3 ngày liền')).toBe(false)
})

test('người mới tinh chưa thấy danh sách việc, chỉ thấy nút bắt đầu', () => {
  openApp('/')
  expect(has('Hôm nay')).toBe(false)
  expect(link(/Bắt đầu/)).toBeTruthy()
})

test('nghe liên tục đủ lâu cũng tính là có học', async () => {
  vi.useFakeTimers({ shouldAdvanceTime: true })
  const cards = createCards(lessons[0].phrases.slice(0, 3).map((phrase) => phrase.id), past)
  const { store } = openApp('/nghe-lien-tuc', { ...EMPTY, cards })
  const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
  await user.click(button('Phát'))
  await act(() => vi.advanceTimersByTimeAsync(5_000))
  expect(store.addDay).not.toHaveBeenCalled()
  await act(() => vi.advanceTimersByTimeAsync(8_000))
  expect(store.addDay).toHaveBeenCalledExactlyOnceWith(today)
})

test('đủ việc hôm nay mà còn thời gian thì có gợi ý học thêm', () => {
  const cards = createCards(lessons[0].phrases.map((phrase) => phrase.id), new Date(Date.now() + 86_400_000))
  const settings = { ...EMPTY.settings, today: { day: today, done: ['chang' as const, 'choi' as const] } }
  openApp('/', { ...EMPTY, cards, settings, lessons: storyDone.slice(0, 1) })
  expect(has('Hôm nay vậy là đủ rồi!')).toBe(true)
  expect(link('Học thêm một chặng truyện').getAttribute('href')).toBe('#/bai/cam-on-xin-loi/chang/1')
  expect(screen.getAllByRole('link', { name: /^Chơi: / })).toHaveLength(2)
})

test('trang chủ chỉ mở sẵn phần đang học', () => {
  openApp('/', { ...EMPTY, lessons: storyDone.slice(0, 3) })
  const open = [...document.querySelectorAll('details[open]')].map((item) => item.querySelector('[role=heading]')?.textContent)
  expect(open).toEqual(['Du lịch'])
  expect(has('3/3 tập')).toBe(true)
})

test('học đủ bảy ngày mà chưa sao lưu thì trang chủ nhắc, xuất xong thì thôi', async () => {
  const days = Array.from({ length: 7 }, (_, index) => daysAgo(index + 1))
  // Lần đầu đóng bảng lưu mà không lưu, lần sau mới lưu.
  const save = vi.fn<(file: File) => Promise<boolean>>().mockResolvedValueOnce(false).mockResolvedValue(true)
  const { user, store } = openApp('/', { ...EMPTY, cards: oneCard, days }, { files: { save } })
  await user.click(button('Xuất file'))
  expect(has(/chưa được sao lưu/)).toBe(true)
  await user.click(button('Xuất file'))
  expect(save.mock.lastCall?.[0].name).toBe(`nghe-noi-${today}.json`)
  expect(store.saveSettings).toHaveBeenCalledWith(expect.objectContaining({ savedDays: 7 }))
  expect(has(/chưa được sao lưu/)).toBe(false)
})

test('chưa đủ bảy ngày thì không nhắc sao lưu', () => {
  openApp('/', { ...EMPTY, cards: oneCard, days: [daysAgo(1), daysAgo(2)] })
  expect(has(/chưa được sao lưu/)).toBe(false)
})

test('để app mở qua đêm: quay lại thì việc hôm nay và thẻ tới hạn được tính lại', async () => {
  vi.useFakeTimers({ now: new Date(2026, 5, 1, 21), toFake: ['Date'] })
  const due = new Date(2026, 5, 2, 4).toISOString()
  const cards = createCards([lessons[0].phrases[0].id], new Date()).map((card) => ({ ...card, due }))
  openApp('/', { ...EMPTY, cards, settings: { ...EMPTY.settings, today: { day: '2026-06-01', done: ['chang'] } } })
  expect(has('Hôm nay vậy là đủ rồi!')).toBe(true)
  vi.setSystemTime(new Date(2026, 5, 2, 7))
  act(() => void document.dispatchEvent(new Event('visibilitychange')))
  expect(has('Hôm nay vậy là đủ rồi!')).toBe(false)
  expect(link(/Ôn 2 thẻ/)).toBeTruthy()
})

test('nghỉ lâu quay lại thì được mời ôn trước, nghỉ một hai hôm thì không', () => {
  openApp('/', { ...EMPTY, cards: oneCard, days: [daysAgo(8), daysAgo(9)] })
  expect(has('Mừng bạn quay lại!')).toBe(true)
  expect(has(/Đã 8 ngày rồi/)).toBe(true)
  expect(screen.getAllByRole('link', { name: 'Ôn 1 thẻ' })[0].getAttribute('href')).toBe('#/on-tap')
  cleanup()
  openApp('/', { ...EMPTY, cards: oneCard, days: [daysAgo(2)] })
  expect(has('Mừng bạn quay lại!')).toBe(false)
})

const installOn = (way: InstallWay) => ({ install: { way: () => way, subscribe: () => () => undefined, install: vi.fn().mockResolvedValue(undefined) } })
const twoDays = { ...EMPTY, days: [daysAgo(0), daysAgo(1)] }

test('mời cài app từ ngày thứ hai, đã hiểu thì thôi', async () => {
  openApp('/', { ...EMPTY, days: [today] }, installOn('android'))
  expect(has('Cho app ra màn hình chính')).toBe(false)
  cleanup()
  const { user, store } = openApp('/', twoDays, installOn('iphone'))
  expect(has(/Thêm vào MH chính/)).toBe(true)
  await user.click(button('Đã hiểu'))
  expect(has('Cho app ra màn hình chính')).toBe(false)
  expect(store.saveSettings).toHaveBeenCalledWith(expect.objectContaining({ isInstallHidden: true }))
})

test('trình duyệt cho cài thẳng thì có nút Cài app, đã cài rồi thì không nhắc', async () => {
  const services = installOn('nut')
  const { user } = openApp('/cai-dat', EMPTY, services)
  await user.click(button('Cài app'))
  expect(services.install.install).toHaveBeenCalledTimes(1)
  cleanup()
  openApp('/cai-dat', EMPTY, installOn('da-cai'))
  expect(has('Cài app vào máy')).toBe(false)
})

test('iPhone: mời cài ngay từ đầu, đã có tiến độ thì chỉ cách mang theo', async () => {
  openApp('/', EMPTY, installOn('iphone'))
  expect(has(/Thêm vào MH chính/)).toBe(true)
  expect(has('Lưu tiến độ')).toBe(false)
  cleanup()
  const save = vi.fn().mockResolvedValue(true)
  const { user } = openApp('/', { ...twoDays, cards: oneCard }, { ...installOn('iphone'), files: { save } })
  await user.click(button('Lưu tiến độ'))
  expect(save).toHaveBeenCalledTimes(1)
})

test('chỉ người đang mở bằng Safari mới thấy cảnh báo Safari xóa dữ liệu', () => {
  openApp('/cai-dat', EMPTY, installOn('iphone'))
  expect(has(/Safari có thể xóa/)).toBe(true)
  cleanup()
  openApp('/cai-dat', EMPTY, installOn('da-cai'))
  expect(has(/Safari có thể xóa/)).toBe(false)
})

test('app vừa cài trên iPhone còn trống thì chỉ chỗ nhập tiến độ', () => {
  openApp('/', EMPTY, { ...installOn('da-cai'), device: 'iphone' })
  expect(screen.getByRole('link', { name: 'Nhập tiến độ' }).getAttribute('href')).toBe('#/cai-dat')
  cleanup()
  openApp('/', twoDays, { ...installOn('da-cai'), device: 'iphone' })
  expect(has('Nhập tiến độ')).toBe(false)
  cleanup()
  openApp('/', EMPTY, { ...installOn('da-cai'), device: 'android' })
  expect(has('Nhập tiến độ')).toBe(false)
})

test('mở từ link trong Zalo thì nhắc chuyển sang trình duyệt ngay từ đầu', () => {
  openApp('/', EMPTY, installOn('trong-app'))
  expect(has('Hãy mở app bằng trình duyệt')).toBe(true)
  expect(has('Cho app ra màn hình chính')).toBe(false)
})
