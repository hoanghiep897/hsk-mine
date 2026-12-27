// @vitest-environment jsdom
import { screen } from '@testing-library/react'
import { expect, test, vi } from 'vitest'
import { EMPTY, openApp, setUpBrowser } from './testApp'

setUpBrowser()

const button = (name: string | RegExp) => screen.getByRole('button', { name })

test('chọn thông tin, app ghép thành bài, tập từng câu rồi nói liền cả bài', async () => {
  const { user, play, store } = openApp('/gioi-thieu')
  expect(button('Chọn ít nhất một mục').hasAttribute('disabled')).toBe(true)
  await user.selectOptions(screen.getByLabelText('Bạn họ gì?'), '阮')
  expect(store.saveSettings).toHaveBeenLastCalledWith(expect.objectContaining({ about: { ho: '阮' } }))
  await user.click(button('Xem bài của tôi'))
  expect(screen.queryByText('Wǒ xìng Ruǎn.')).not.toBeNull()

  await user.click(button('Tập từng câu'))
  expect(screen.queryByText('Chào mọi người!')).not.toBeNull()
  for (let index = 0; index < 4; index += 1) {
    await user.click(button('Xem câu mẫu'))
    await user.click(button('Nói được'))
  }
  expect(play.mock.calls.map(([clip]) => clip.hanzi)).toContain('我姓阮。')

  expect(screen.queryByText('Nói liền cả bài bằng tiếng Trung')).not.toBeNull()
  expect(screen.queryByText('Wǒ xìng Ruǎn.')).toBeNull()
  await user.click(button('Nói xong, xem câu mẫu'))
  expect(screen.queryByText('Wǒ xìng Ruǎn.')).not.toBeNull()
  await user.click(button('Xong'))
  expect(button('Sửa thông tin')).toBeTruthy()
})

test('nghe hỏi rồi trả lời: chỉ có tiếng, xem chữ khi cần, đáp án là câu của mình', async () => {
  const { user, play } = openApp('/gioi-thieu', { ...EMPTY, settings: { ...EMPTY.settings, about: { ho: '黄' } } })
  await user.click(button('Nghe hỏi rồi trả lời'))
  const asked = play.mock.lastCall![0].hanzi
  expect(['您贵姓？', '你是哪国人？']).toContain(asked)
  expect(screen.queryByText(/guìxìng|nǎ guó/)).toBeNull()
  await user.click(button('Xem họ hỏi gì'))
  expect(screen.queryByText(/guìxìng|nǎ guó/)).not.toBeNull()
  await user.click(button('Xem câu mẫu'))
  expect(play.mock.lastCall![0].hanzi).toBe(asked === '您贵姓？' ? '我姓黄。' : '我是越南人。')
  await user.click(button('Nói được'))
  await user.click(button('Xem câu mẫu'))
  await user.click(button('Nói được'))
  expect(button('Nghe hỏi rồi trả lời')).toBeTruthy()
})

test('đã có bài thì mở ra là thấy bài, bỏ hết lựa chọn thì phải chọn lại', async () => {
  const { user } = openApp('/gioi-thieu', { ...EMPTY, settings: { ...EMPTY.settings, about: { ho: '黄' } } })
  expect(screen.queryByText('Wǒ xìng Huáng.')).not.toBeNull()
  await user.click(button('Sửa thông tin'))
  await user.selectOptions(screen.getByLabelText('Bạn họ gì?'), '')
  expect(button('Chọn ít nhất một mục')).toBeTruthy()
})

test('ghi cả bài: không tự dừng, phải dừng ghi mới xem mẫu, bản ghi được giữ và nghe lại được', async () => {
  URL.createObjectURL = () => 'blob:x'
  URL.revokeObjectURL = () => undefined
  let finish: (recording: Blob) => void = () => undefined
  const start = vi.fn(() =>
    Promise.resolve({
      ok: true as const,
      recording: { canAutoStop: false, stop: () => finish(new Blob(['x'])), result: new Promise<Blob>((resolve) => (finish = resolve)) },
    }),
  )
  const first = { recording: new Blob(['a']), at: new Date(2026, 0, 1) }
  const keep = vi.fn((lessonId: string, recording: Blob, at: Date) => Promise.resolve({ lessonId, first, latest: { recording, at } }))
  const { user } = openApp('/gioi-thieu', { ...EMPTY, settings: { ...EMPTY.settings, about: { ho: '黄' } } }, {
    recorder: { unavailableReason: () => null, start },
    diary: { list: () => Promise.resolve([{ lessonId: 'tu-gioi-thieu', first, latest: null }]), keep, clear: () => Promise.resolve(true) },
  })
  await user.click(button('Nói liền cả bài'))
  expect(await screen.findByRole('button', { name: 'Lần đầu, 1/1/2026' })).toBeTruthy()

  await user.click(button('Bấm để ghi âm'))
  expect(start).toHaveBeenCalledWith(expect.any(Function), 'bai')
  expect(button('Nói xong thì dừng ghi trước').hasAttribute('disabled')).toBe(true)
  await user.click(button('Đang ghi, bấm để dừng'))
  expect(await screen.findByText(/Đã giữ trên máy này/)).toBeTruthy()
  expect(keep).toHaveBeenCalledWith('tu-gioi-thieu', expect.any(Blob), expect.any(Date))

  await user.click(button('Nói xong, xem câu mẫu'))
  expect(button('Giọng tôi')).toBeTruthy()
  expect(screen.queryByRole('button', { name: 'Mẫu rồi tôi' })).toBeNull()
})
