// @vitest-environment jsdom
import { cleanup, screen } from '@testing-library/react'
import { beforeEach, expect, test, vi } from 'vitest'
import { lessons, messages } from '../core/content/loadContent'
import { keepsakeLine } from '../features/voice/keepsake'
import type { VoiceClip, VoiceEntry } from '../platform/storage/voiceDiary'
import type { Services } from './services'
import { EMPTY, openApp, setUpBrowser } from './testApp'

setUpBrowser()
beforeEach(() => {
  URL.createObjectURL = () => 'blob:x'
  URL.revokeObjectURL = () => undefined
})

const [lesson] = lessons
const clip = (date: number): VoiceClip => ({ recording: new Blob(['x']), at: new Date(2026, 0, date) })
const button = (name: string | RegExp) => screen.getByRole('button', { name })
const recorder: Services['recorder'] = {
  unavailableReason: () => null,
  start: () => Promise.resolve({ ok: true, recording: { canAutoStop: true, stop: () => undefined, result: Promise.resolve(new Blob(['x'])) } }),
}

/** Kho giả. Quy tắc giữ bản nào đã có test riêng ở voiceDiary.test.ts. */
function fakeDiary(initial: readonly VoiceEntry[] = [], canSave = true) {
  let entries = initial
  return {
    list: () => Promise.resolve([...entries]),
    keep: vi.fn((lessonId: string, recording: Blob, at: Date) => {
      if (!canSave) return Promise.resolve(null)
      const old = entries.find((entry) => entry.lessonId === lessonId)
      const entry: VoiceEntry = old ? { ...old, latest: { recording, at } } : { lessonId, first: { recording, at }, latest: null }
      entries = [...entries.filter((item) => item !== old), entry]
      return Promise.resolve(entry)
    }),
    clear: () => {
      entries = []
      return Promise.resolve(true)
    },
  }
}

async function finishDialogue(services: Partial<Services>) {
  const app = openApp(`/bai/${lesson.id}/hoi-thoai`, EMPTY, services)
  await app.user.click(await screen.findByRole('button', { name: /Khó hơn/ }))
  while (!screen.queryByText('Giữ giọng của bạn')) {
    if (screen.queryByText(/Hết tập/)) break
    const steps = screen.getAllByRole('button', { name: /^(Tiếp|Xem câu mẫu|Tôi nói rồi|Kết thúc)$/ })
    await app.user.click(steps[steps.length - 1])
  }
  return app
}

test('hết tập: ghi một câu thì được giữ lại, chưa có gì để so', async () => {
  const diary = fakeDiary()
  const { user } = await finishDialogue({ diary, recorder })
  await user.click(button('Bấm để ghi âm'))
  expect(await screen.findByText(/Đã giữ trên máy này/)).toBeTruthy()
  expect(diary.keep).toHaveBeenCalledWith(lesson.id, expect.any(Blob), expect.any(Date))
  expect(screen.queryByRole('button', { name: 'Giọng tôi lần đầu' })).toBeNull()
})

test('hết tập lần sau: nghe được giọng lần đầu, cả trước và sau khi ghi lại', async () => {
  const diary = fakeDiary([{ lessonId: lesson.id, first: clip(1), latest: null }])
  const { user } = await finishDialogue({ diary, recorder })
  expect(await screen.findByText(/ngày 1\/1\/2026/)).toBeTruthy()
  await user.click(button('Giọng tôi lần đầu'))
  await user.click(button('Bấm để ghi âm'))
  expect(await screen.findByText(/Đã giữ trên máy này/)).toBeTruthy()
  expect(button('Giọng tôi lần đầu')).toBeTruthy()
})

test('hết tập: máy không lưu được thì nói rõ; máy không ghi âm được thì không mời', async () => {
  const { user } = await finishDialogue({ diary: fakeDiary([], false), recorder })
  await user.click(button('Bấm để ghi âm'))
  expect(await screen.findByText(/Máy không cho lưu bản ghi/)).toBeTruthy()
  cleanup()
  await finishDialogue({ diary: fakeDiary(), recorder: { ...recorder, unavailableReason: () => 'unsupported' } })
  expect(screen.queryByText('Giữ giọng của bạn')).toBeNull()
})

test('album: nghe lại lần đầu và mới nhất, xóa phải hỏi lại', async () => {
  const diary = fakeDiary([
    { lessonId: lessons[1].id, first: clip(3), latest: null },
    { lessonId: lesson.id, first: clip(1), latest: clip(9) },
  ])
  const { user } = openApp('/album', EMPTY, { diary })
  expect(await screen.findByRole('button', { name: /^Lần đầu\s*1\/1\/2026/ })).toBeTruthy()
  expect(button(/^Mới nhất\s*9\/1\/2026/)).toBeTruthy()
  expect(button(/^Nghe\s*3\/1\/2026/)).toBeTruthy()
  expect(screen.getByText(keepsakeLine(lesson).pinyin)).toBeTruthy()
  await user.click(button('Xóa hết bản ghi giọng'))
  await user.click(button('Hủy'))
  await user.click(button('Xóa hết bản ghi giọng'))
  await user.click(button('Xóa'))
  expect(screen.queryByText('Giọng của bạn')).toBeNull()
})

test('album: chưa ghi lần nào thì không có mục giọng', async () => {
  openApp('/album')
  expect(await screen.findByText('Cột mốc')).toBeTruthy()
  expect(screen.queryByText('Giọng của bạn')).toBeNull()
})

test('album: bài tự giới thiệu đứng đầu, có cả đoạn kể lại, mã lạ thì bỏ qua', async () => {
  const diary = messages.find(({ kind }) => kind === 'nhat-ky')!
  const voices = fakeDiary([
    { lessonId: lesson.id, first: clip(1), latest: null },
    { lessonId: 'tu-gioi-thieu', first: clip(2), latest: null },
    { lessonId: `ke-lai/${diary.id}`, first: clip(3), latest: null },
    { lessonId: 'ma-la', first: clip(4), latest: null },
  ])
  openApp('/album', EMPTY, { diary: voices })
  await screen.findByText('Cả bài nói về bạn')
  expect(screen.getByText(diary.title)).toBeTruthy()
  expect(screen.getAllByRole('button', { name: /^Nghe\s*\d/ }).map((item) => item.textContent)).toEqual(['Nghe2/1/2026', 'Nghe1/1/2026', 'Nghe3/1/2026'])
})
