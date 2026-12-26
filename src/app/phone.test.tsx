// @vitest-environment jsdom
import { act, screen, waitFor } from '@testing-library/react'
import { expect, test, vi } from 'vitest'
import { lessons } from '../core/content/loadContent'
import { createCards } from '../core/srs/scheduler'
import { EMPTY, openApp, setUpBrowser } from './testApp'

setUpBrowser()
const button = (name: string | RegExp) => screen.getByRole('button', { name })
const link = (name: string | RegExp) => screen.getByRole('link', { name })
const heading = (name: string | RegExp) => screen.findByRole('heading', { name })
const pressBack = () => act(() => history.back())
const learned = { ...EMPTY, cards: createCards(lessons[0].phrases.map((phrase) => phrase.id), new Date()) }

test('đóng bài thì lùi về trang trước, bấm back không mở lại bài vừa đóng', async () => {
  const { user } = openApp('/')
  await user.click(link('Luyện tập'))
  await user.click(await screen.findByRole('link', { name: /Nghe số, giá, giờ/ }))
  await heading('Nghe số, giá, giờ')
  await user.click(screen.getAllByRole('link', { name: 'Luyện tập' })[0])
  await heading('Luyện tập')
  pressBack()
  expect(await heading('Nghe Nói')).toBeTruthy()
})

test('xem qua nhiều mục rồi bấm back thì về Học', async () => {
  const { user } = openApp('/')
  await user.click(link('Sổ câu'))
  await heading('Sổ câu')
  await user.click(link('Cài đặt'))
  await heading('Cài đặt')
  pressBack()
  expect(await heading('Nghe Nói')).toBeTruthy()
})

test('chạm đúp vào mục Học chỉ lùi một lần', async () => {
  const { user } = openApp('/luyen-tap')
  await user.click(link(/Nghe số, giá, giờ/))
  await heading('Nghe số, giá, giờ')
  const go = vi.spyOn(history, 'go')
  act(() => {
    const back = screen.getAllByRole('link', { name: 'Luyện tập' })[0]
    back.click()
    back.click()
  })
  expect(await heading('Luyện tập')).toBeTruthy()
  expect(go).toHaveBeenCalledTimes(1)
  go.mockRestore()
})

test('back giữa lượt nghe số thì về danh sách, không văng ra ngoài', async () => {
  const { user } = openApp('/')
  await user.click(link('Luyện tập'))
  await user.click(await screen.findByRole('link', { name: /Nghe số, giá, giờ/ }))
  await user.click(await screen.findByRole('button', { name: /Nghe giờ/ }))
  expect(await screen.findByText('Mấy giờ?')).toBeTruthy()
  pressBack()
  expect(await heading('Nghe số, giá, giờ')).toBeTruthy()
})

test('back giữa chặng thì hỏi trước, chọn Thoát mới rời', async () => {
  const { user } = openApp('/')
  await user.click(link(/Lời chào đầu tiên/))
  await user.click(await screen.findByRole('button', { name: /Bắt đầu|Vào học|Tiếp/ }))
  pressBack()
  expect(await heading('Dừng ở đây?')).toBeTruthy()
  await user.click(button('Học tiếp'))
  await waitFor(() => expect(screen.queryByRole('heading', { name: 'Dừng ở đây?' })).toBeNull())
  pressBack()
  await user.click(await screen.findByRole('button', { name: 'Thoát' }))
  expect(await heading('Nghe Nói')).toBeTruthy()
})

test('đang hỏi mà back lần nữa thì đóng hộp hỏi và ở lại', async () => {
  const { user } = openApp('/')
  await user.click(link(/Lời chào đầu tiên/))
  await user.click(await screen.findByRole('button', { name: /Bắt đầu|Vào học|Tiếp/ }))
  pressBack()
  await heading('Dừng ở đây?')
  pressBack()
  await waitFor(() => expect(screen.queryByRole('heading', { name: 'Dừng ở đây?' })).toBeNull())
  expect(button('Đóng')).toBeTruthy()
})

test('đang đưa máy cho người khác xem mà back thì chỉ đóng thẻ', async () => {
  const { user } = openApp('/')
  await user.click(link('Sổ câu'))
  await user.type(await screen.findByRole('searchbox'), 'nha ve sinh')
  await user.click(screen.getAllByRole('button', { name: /Nhà vệ sinh/ })[0])
  await user.click(button('Đưa họ xem'))
  await screen.findByRole('dialog')
  pressBack()
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  expect(await heading('Sổ câu')).toBeTruthy()
})

test('back giữa lượt ôn thì hỏi, còn bấm Đóng thì thoát luôn', async () => {
  const { user } = openApp('/luyen-tap', learned)
  await user.click(link('Ôn ngay'))
  await user.click(await screen.findByRole('button', { name: 'Xem đáp án' }))
  await user.click(button(/^Dễ/))
  pressBack()
  expect(await screen.findByText(/Các thẻ đã trả lời vẫn được tính/)).toBeTruthy()
  await user.click(button('Học tiếp'))
  await user.click(link('Đóng'))
  expect(await heading('Luyện tập')).toBeTruthy()
})

test('bấm mục đang mở thì cuộn lên đầu', async () => {
  const scroll = vi.fn()
  const { user } = openApp('/so-cau')
  vi.stubGlobal('scrollTo', scroll)
  await user.click(link('Sổ câu'))
  expect(scroll).toHaveBeenCalledWith({ top: 0, behavior: 'smooth' })
})

test('trả lời thì rung, kể cả khi tắt âm báo', async () => {
  const answerOnce = async (settings: typeof EMPTY.settings) => {
    const { user, haptics, effects } = openApp('/nghe-so', { ...learned, settings })
    await user.click(button(/Nghe giờ/))
    await user.click(screen.getAllByRole('button', { name: /\d+:\d+|giờ/ })[0])
    return { haptics: haptics.play, sounds: effects.play }
  }
  const silent = await answerOnce({ ...EMPTY.settings, sounds: false })
  expect(silent.haptics).toHaveBeenCalledTimes(1)
  expect(silent.sounds).not.toHaveBeenCalled()
})

test('tắt rung trong Cài đặt', async () => {
  const { user, store } = openApp('/cai-dat')
  await user.click(screen.getByRole('switch', { name: 'Rung khi trả lời' }))
  expect(store.saveSettings).toHaveBeenCalledWith(expect.objectContaining({ vibration: false }))
})

test('máy thiếu giọng Trung: trang chủ báo ngay, chỉ hiện cách cài của máy đang dùng', async () => {
  openApp('/', EMPTY, { speech: { voiceStatus: () => Promise.resolve({ status: 'missing' }) } })
  const notice = await screen.findByRole('alert')
  expect(notice.textContent).toContain('công cụ của Google')
  expect(notice.textContent).not.toContain('Tingting')
})

test('không nhận ra loại máy thì hiện cách cài của mọi máy', async () => {
  openApp('/cai-dat', EMPTY, { device: 'khac', speech: { voiceStatus: () => Promise.resolve({ status: 'missing' }) } })
  expect((await screen.findByRole('alert')).textContent).toMatch(/iPhone.*Android.*Mac.*Windows/)
})
