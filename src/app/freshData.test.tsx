// @vitest-environment jsdom
import { act, screen } from '@testing-library/react'
import { expect, test, vi } from 'vitest'
import type { Snapshot } from '../core/progress/backup'
import { EMPTY, openApp, setUpBrowser } from './testApp'

setUpBrowser()

const comeBack = () => act(async () => void document.dispatchEvent(new Event('visibilitychange')))
const dark: Snapshot = { ...EMPTY, settings: { ...EMPTY.settings, theme: 'dark' } }
const isOn = (name: string) => (screen.getByRole('radio', { name }) as HTMLInputElement).checked

test('đổi cài đặt ở tab khác: quay lại thì thấy ngay, và không ghi đè mất', async () => {
  const { user, store } = openApp('/cai-dat')
  store.load.mockResolvedValue(dark)
  await comeBack()
  expect(isOn('Tối')).toBe(true)
  await user.click(screen.getByText('Hiện chữ Hán'))
  expect(store.saveSettings).toHaveBeenLastCalledWith({ ...dark.settings, showHanzi: false })
})

test('có lần ghi bị lỗi: không đọc lại kho, để giữ phần chỉ còn trong bộ nhớ', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => undefined)
  const { user, store } = openApp('/cai-dat')
  store.saveSettings.mockRejectedValue(new Error('đầy'))
  await user.click(screen.getByRole('radio', { name: 'Tối' }))
  await comeBack()
  expect(store.load).not.toHaveBeenCalled()
  expect(isOn('Tối')).toBe(true)
})

test('đang đọc lại mà người học bấm: giữ điều vừa bấm', async () => {
  const { user, store } = openApp('/cai-dat')
  const reading = Promise.withResolvers<Snapshot>()
  store.load.mockReturnValue(reading.promise)
  await comeBack()
  await user.click(screen.getByRole('radio', { name: 'Sáng' }))
  await act(async () => reading.resolve(dark))
  expect(isOn('Sáng')).toBe(true)
})

test('đọc lại bị lỗi thì dùng tiếp dữ liệu đang có', async () => {
  vi.spyOn(console, 'warn').mockImplementation(() => undefined)
  const { store } = openApp('/cai-dat', dark)
  store.load.mockRejectedValue(new Error('mất kết nối'))
  await comeBack()
  expect(isOn('Tối')).toBe(true)
})
