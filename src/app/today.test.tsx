// @vitest-environment jsdom
import { act, cleanup, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, test, vi } from 'vitest'
import { lessons } from '../core/content/loadContent'
import { PATH_PARTS } from '../core/progress/progress'
import { calendarKey, dayKey } from '../core/progress/studyDay'
import type { Snapshot } from '../core/progress/backup'
import { answerCard, createCards } from '../core/srs/scheduler'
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

test('thẻ của câu đã gỡ khỏi bài không bị đếm là cần ôn', () => {
  const cards = [...oneCard, ...createCards(['cau-da-go'], past)]
  openApp('/luyen-tap', { ...EMPTY, cards })
  expect(has('1 thẻ cần ôn')).toBe(true)
  cleanup()
  openApp('/luyen-tap', { ...EMPTY, cards: cards.slice(1) })
  expect(has('Chưa có thẻ cần ôn')).toBe(true)
})

test('ôn xong thẻ thì việc ôn hôm nay được đánh dấu, đủ việc thì app bảo nghỉ', async () => {
  const settings = { ...EMPTY.settings, today: { day: today, done: ['chang' as const, 'choi' as const] } }
  const { user, store } = openApp('/on-tap', { ...EMPTY, cards: oneCard, lessons: storyDone, settings })
  await user.click(button('Xem đáp án'))
  await user.click(button(/^Dễ/))
  expect(store.saveSettings).toHaveBeenCalledWith(expect.objectContaining({ today: { day: today, done: ['chang', 'choi', 'on'] } }))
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

test('chơi thêm thì không mời lại đúng trò vừa chơi hôm nay', () => {
  const cards = createCards(lessons.slice(0, 4).flatMap(({ phrases }) => phrases.map(({ id }) => id)), new Date(Date.now() + 86_400_000))
  const suggested = (played: string[]) => {
    const settings = { ...EMPTY.settings, today: { day: today, done: ['chang' as const, 'choi' as const], played } }
    openApp('/', { ...EMPTY, cards, settings, lessons: storyDone.slice(0, 4) })
    const paths = screen.getAllByRole('link', { name: /^Chơi: / }).map((item) => item.getAttribute('href')!.slice(1))
    cleanup()
    return paths
  }
  const first = suggested([])
  const second = suggested(first)
  expect(second).toHaveLength(2)
  expect(second.filter((path) => first.includes(path))).toEqual([])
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
  expect(save.mock.lastCall?.[0].name).toBe(`nghe-noi-${calendarKey(new Date())}.json`)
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
  openApp('/', { ...EMPTY, cards, settings: { ...EMPTY.settings, today: { day: '2026-06-01', done: ['chang', 'choi'] } } })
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

test('thẻ dồn quá 60 thì việc ôn đứng đầu, ôn một lượt rồi app vẫn nhắc ôn thêm', () => {
  const manyCards = createCards(lessons.slice(0, 4).flatMap(({ phrases }) => phrases.map(({ id }) => id)), past)
  openApp('/', { ...EMPTY, cards: manyCards })
  const tasks = screen.getAllByRole('link').map((item) => item.textContent)
  expect(tasks.findIndex((text) => /^Ôn 20 thẻ/.test(text))).toBeLessThan(tasks.indexOf('Học một chặng truyện'))
  expect(has(/Đang dồn 80 thẻ/)).toBe(true)

  cleanup()
  openApp('/', { ...EMPTY, cards: manyCards, settings: { ...EMPTY.settings, today: { day: today, done: ['chang', 'on', 'choi'] } } })
  expect(has(/Còn 80 thẻ đang dồn/)).toBe(true)
  expect(link('Ôn thêm 20 thẻ').getAttribute('href')).toBe('#/on-tap')
})

test('thẻ chưa dồn thì học truyện trước', () => {
  openApp('/', { ...EMPTY, cards: oneCard })
  const tasks = screen.getAllByRole('link').map((item) => item.textContent)
  expect(tasks.indexOf('Học một chặng truyện')).toBeLessThan(tasks.indexOf('Ôn 1 thẻ'))
  expect(has(/Đang dồn/)).toBe(false)
})

test('hết truyện thì mỗi ngày đóng vai lại một tập, không nhắc học câu mới', () => {
  const manyCards = createCards(lessons.slice(0, 4).flatMap(({ phrases }) => phrases.map(({ id }) => id)), past)
  openApp('/', { ...EMPTY, cards: manyCards, lessons: storyDone })
  expect(link(/^Đóng vai lại: /).getAttribute('href')).toMatch(/^#\/bai\/.+\/hoi-thoai$/)
  expect(has(/học câu mới/)).toBe(false)
  expect(has('Học một chặng truyện')).toBe(false)
})

test('ôn một lượt mà còn hơn 40 thẻ thì việc ôn chưa xong, thêm một lượt mới xong', async () => {
  const cards = createCards(lessons.slice(0, 5).flatMap(({ phrases }) => phrases.map(({ id }) => id)), past).map((card) => answerCard(card, 'kho', past))
  const due = cards.map((card) => ({ ...card, due: past.toISOString() }))
  const { user, store } = openApp('/on-tap', { ...EMPTY, cards: due, lessons: storyDone })
  const round = async () => {
    for (let count = 0; count < 20; count++) {
      await user.click(button('Xem đáp án'))
      await user.click(button(/^Dễ/))
    }
  }
  const reviewDone = expect.objectContaining({ today: { day: today, done: ['on'] } })
  await round()
  expect(has(/Còn 80 thẻ tới hạn. Thêm một lượt nữa/)).toBe(true)
  expect(screen.queryByRole('link', { name: 'Về trang chủ' })).toBeNull()
  expect(store.saveSettings).not.toHaveBeenCalledWith(reviewDone)
  await user.click(button('Ôn tiếp'))
  await round()
  expect(has(/Còn 60 thẻ, để mai ôn cũng được/)).toBe(true)
  expect(link('Về trang chủ')).toBeTruthy()
  expect(store.saveSettings).toHaveBeenCalledWith(reviewDone)
})

test('mới ôn một lượt thì trang chủ nói còn một lượt nữa', () => {
  const ids = lessons.slice(0, 4).flatMap(({ phrases }) => phrases.map(({ id }) => id))
  const cards = createCards(ids, past).map((card, index) => ({ ...answerCard(card, 'nho', past), due: past.toISOString(), ...(index < 5 && { reps: 2, lastReview: new Date().toISOString() }) }))
  openApp('/', { ...EMPTY, cards })
  expect(has(/thẻ tới hạn, thêm một lượt là xong phần hôm nay/)).toBe(true)
  expect(link(/^Ôn thêm 20 thẻ/)).toBeTruthy()
})

test('trang chủ cho biết hôm nay và cả tuần học bao lâu, chưa học thì không hiện', () => {
  vi.useFakeTimers({ now: new Date(2026, 0, 7, 20), toFake: ['Date'] })
  openApp('/', { ...EMPTY, lessons: storyDone.slice(0, 1) }, { clock: { read: () => ({ '2026-01-07': 25 * 60_000, '2026-01-05': 60 * 60_000 }) } })
  expect(has('Hôm nay 25 phút, cả tuần 1 giờ 25 phút')).toBe(true)
  cleanup()
  openApp('/', { ...EMPTY, lessons: storyDone.slice(0, 1) })
  expect(has(/cả tuần/)).toBe(false)
})

test('đã học mà chưa đặt mục tiêu thì có lối vào, đặt rồi thì thôi', () => {
  const clock = { read: () => ({ [today]: 12 * 60_000 }) }
  openApp('/', { ...EMPTY, lessons: storyDone.slice(0, 1) }, { clock })
  expect(screen.getByRole('link', { name: 'Đặt mục tiêu mỗi ngày' }).getAttribute('href')).toBe('#/cai-dat')
  cleanup()
  openApp('/', { ...EMPTY, settings: { ...EMPTY.settings, goal: '15' }, lessons: storyDone.slice(0, 1) }, { clock })
  expect(screen.queryByRole('link', { name: 'Đặt mục tiêu mỗi ngày' })).toBeNull()
})

test('đặt mục tiêu phút thì trang chủ đếm tới mục tiêu, đủ thì khen', async () => {
  const { user, store } = openApp('/cai-dat')
  await user.click(screen.getByRole('radio', { name: '45' }))
  expect(store.saveSettings).toHaveBeenLastCalledWith(expect.objectContaining({ goal: '45' }))
  cleanup()
  vi.useFakeTimers({ now: new Date(2026, 0, 7, 20), toFake: ['Date'] })
  const openHome = (minutes: number) => {
    const settings = { ...EMPTY.settings, goal: '45' as const }
    openApp('/', { ...EMPTY, settings, lessons: storyDone.slice(0, 1) }, { clock: { read: () => ({ '2026-01-07': minutes * 60_000 }) } })
  }
  openHome(20)
  expect(has(/Hôm nay 20\/45 phút/)).toBe(true)
  expect(has(/Đủ mục tiêu/)).toBe(false)
  cleanup()
  openHome(46)
  expect(has(/Đủ mục tiêu/)).toBe(true)
})

test('xong ba việc mà chưa đủ mục tiêu phút thì báo còn bao lâu, không bảo nghỉ', () => {
  const cards = createCards(lessons[0].phrases.map((phrase) => phrase.id), new Date(Date.now() + 86_400_000))
  const settings = { ...EMPTY.settings, goal: '30' as const, today: { day: today, done: ['chang' as const, 'choi' as const] } }
  openApp('/', { ...EMPTY, cards, settings, lessons: storyDone.slice(0, 1) }, { clock: { read: () => ({ [today]: 12 * 60_000 }) } })
  expect(has(/Còn 18 phút nữa là đủ mục tiêu/)).toBe(true)
  expect(has(/Nghỉ được rồi/)).toBe(false)
})

test('sáng thứ Hai có dòng tổng kết tuần trước', () => {
  vi.useFakeTimers({ now: new Date(2026, 0, 12, 9), toFake: ['Date'] })
  const clock = { read: () => ({ '2026-01-06': 80 * 60_000 }) }
  openApp('/', { ...EMPTY, days: ['2026-01-06', '2026-01-11'], lessons: storyDone.slice(0, 1) }, { clock })
  expect(has(/Tuần trước: học 2 ngày, 1 giờ 20 phút/)).toBe(true)
})
