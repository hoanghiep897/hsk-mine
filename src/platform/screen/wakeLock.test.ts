import { expect, test, vi } from 'vitest'
import { createScreenAwake } from './wakeLock'

test('giữ màn hình sáng rồi thả ra', async () => {
  const release = vi.fn().mockResolvedValue(undefined)
  const request = vi.fn().mockResolvedValue({ release })
  const stop = createScreenAwake({ request }).keepOn()
  expect(request).toHaveBeenCalledWith('screen')
  stop()
  await vi.waitFor(() => expect(release).toHaveBeenCalledOnce())
})

test('máy từ chối hoặc không hỗ trợ thì không báo lỗi ra ngoài', async () => {
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
  createScreenAwake({ request: () => Promise.reject(new Error('pin yếu')) }).keepOn()()
  await vi.waitFor(() => expect(warn).toHaveBeenCalledOnce())
  expect(() => createScreenAwake(undefined).keepOn()()).not.toThrow()
})

test('quay lại app thì xin giữ sáng lần nữa, tắt rồi thì thôi', async () => {
  const release = vi.fn().mockResolvedValue(undefined)
  const request = vi.fn().mockResolvedValue({ release })
  const page = Object.assign(new EventTarget(), { visibilityState: 'hidden' as DocumentVisibilityState })
  const stop = createScreenAwake({ request }, page as unknown as Document).keepOn()
  page.dispatchEvent(new Event('visibilitychange'))
  expect(request).toHaveBeenCalledOnce()
  page.visibilityState = 'visible'
  page.dispatchEvent(new Event('visibilitychange'))
  expect(request).toHaveBeenCalledTimes(2)
  stop()
  page.dispatchEvent(new Event('visibilitychange'))
  expect(request).toHaveBeenCalledTimes(2)
})
