// @vitest-environment jsdom
import { act, cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, test, vi } from 'vitest'
import { EMPTY, openApp, setUpBrowser } from './testApp'
import { UpdateBanner } from './UpdateBanner'

const pwa = vi.hoisted(() => ({ needsRefresh: false, update: vi.fn(), options: {} as { onRegisteredSW?: (url: string, registration?: unknown) => void } }))
vi.mock('virtual:pwa-register/react', () => ({
  useRegisterSW: (options: typeof pwa.options) => {
    pwa.options = options
    return { needRefresh: [pwa.needsRefresh], updateServiceWorker: pwa.update }
  },
}))
vi.mock('../features/album/AlbumPage', () => ({
  AlbumPage: () => {
    throw new Error('hỏng')
  },
}))

setUpBrowser()

test('một màn bị lỗi: không trắng trang, và vẫn mang được tiến độ ra ngoài', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => undefined)
  const save = vi.fn().mockResolvedValue(true)
  const { user } = openApp('/album', { ...EMPTY, days: ['2026-01-01'] }, { files: { save } })
  expect(await screen.findByRole('heading', { name: 'App gặp lỗi' })).toBeTruthy()
  expect(screen.getByRole('button', { name: 'Mở lại app' })).toBeTruthy()
  // React dựng màn lỗi hai lần liền nhau, chờ lần sau xong rồi mới bấm.
  await act(() => new Promise((resolve) => setTimeout(resolve, 0)))
  await user.click(screen.getByRole('button', { name: /Xuất file sao lưu/ }))
  expect(save).toHaveBeenCalledTimes(1)
  const file: File = save.mock.calls[0][0]
  expect(await file.text()).toContain('2026-01-01')
})

test('có bản mới: mời tải lại chứ không tự tải', async () => {
  render(<UpdateBanner />)
  expect(screen.queryByText('Có bản mới của app.')).toBeNull()
  cleanup()
  pwa.needsRefresh = true
  render(<UpdateBanner />)
  expect(pwa.update).not.toHaveBeenCalled()
  await userEvent.click(screen.getByRole('button', { name: 'Tải lại' }))
  expect(pwa.update).toHaveBeenCalledWith(true)
})

test('quay lại app sau hơn một giờ thì hỏi bản mới', async () => {
  vi.useFakeTimers()
  render(<UpdateBanner />)
  const update = vi.fn().mockResolvedValue(undefined)
  pwa.options.onRegisteredSW?.('sw.js', { update })
  const comeBack = () => act(() => void document.dispatchEvent(new Event('visibilitychange')))
  comeBack()
  expect(update).not.toHaveBeenCalled()
  vi.setSystemTime(Date.now() + 2 * 3_600_000)
  comeBack()
  expect(update).toHaveBeenCalledTimes(1)
})
