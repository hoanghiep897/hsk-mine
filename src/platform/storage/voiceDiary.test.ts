import 'fake-indexeddb/auto'
import { afterEach, expect, test, vi } from 'vitest'
import { createVoiceDiary } from './voiceDiary'

afterEach(() => vi.unstubAllGlobals())

const voice = (text: string) => new Blob([text], { type: 'audio/mp4' })
const day = (date: number) => new Date(2026, 0, date)

test('giữ mãi bản đầu tiên, bản mới nhất thì thay dần', async () => {
  const diary = createVoiceDiary('g1')
  expect(await diary.list()).toEqual([])
  expect((await diary.keep('chao-hoi', voice('một'), day(1)))?.latest).toBeNull()
  await diary.keep('chao-hoi', voice('hai'), day(2))
  await diary.keep('chao-hoi', voice('ba'), day(3))
  const [entry, ...rest] = await diary.list()
  expect(rest).toEqual([])
  expect(entry.first.at).toEqual(day(1))
  expect(await entry.first.recording.text()).toBe('một')
  expect(entry.first.recording.type).toBe('audio/mp4')
  expect(entry.latest?.at).toEqual(day(3))
  expect(await entry.latest?.recording.text()).toBe('ba')
})

test('ghi lại ngay trong ngày đầu thì thay bản đầu, không giữ bản nói vấp', async () => {
  const diary = createVoiceDiary('g4')
  await diary.keep('chao-hoi', voice('vấp'), new Date(2026, 0, 1, 20))
  await diary.keep('chao-hoi', voice('tốt'), new Date(2026, 0, 1, 21))
  const [entry] = await diary.list()
  expect(await entry.first.recording.text()).toBe('tốt')
  expect(entry.latest).toBeNull()
})

test('xóa hết thì lần ghi sau lại là bản đầu tiên', async () => {
  const diary = createVoiceDiary('g2')
  await diary.keep('chao-hoi', voice('một'), day(1))
  expect(await diary.clear()).toBe(true)
  expect(await diary.list()).toEqual([])
  expect((await diary.keep('chao-hoi', voice('hai'), day(2)))?.first.at).toEqual(day(2))
})

test('máy không cho lưu thì báo không giữ được, không làm hỏng màn hình', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => undefined)
  vi.stubGlobal('indexedDB', { open: () => { throw new DOMException('không cho', 'SecurityError') } })
  const diary = createVoiceDiary('g3')
  expect(await diary.list()).toEqual([])
  expect(await diary.keep('chao-hoi', voice('một'), day(1))).toBeNull()
  expect(await diary.clear()).toBe(false)
})
