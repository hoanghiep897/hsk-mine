// @vitest-environment jsdom
import { act, screen } from '@testing-library/react'
import { beforeEach, expect, test, vi } from 'vitest'
import { fakeVoice } from '../core/speech/testVoice'
import type { Services } from './services'
import { EMPTY, openApp, setUpBrowser } from './testApp'

setUpBrowser()
beforeEach(() => {
  // jsdom không có hai hàm này.
  URL.createObjectURL = () => 'blob:x'
  URL.revokeObjectURL = () => undefined
})

const button = (name: string | RegExp) => screen.getByRole('button', { name })
const recorder: Services['recorder'] = {
  unavailableReason: () => null,
  start: () => Promise.resolve({ ok: true, recording: { canAutoStop: true, stop: () => undefined, result: Promise.resolve(new Blob(['x'])) } }),
}

test('tập nói thanh: ghi xong thấy giọng đi hướng nào, cuối lượt đếm số âm đúng hướng', async () => {
  // Lần nào cũng nói cao và đều, nên chỉ hai âm thanh 1 là đúng hướng.
  const decode = vi.fn(() => Promise.resolve(fakeVoice([200, 200])))
  const { user } = openApp('/luyen-thanh', EMPTY, { recorder, voice: { decode } })
  await user.click(button(/^Tập nói bốn thanh/))
  for (let index = 0; index < 8; index++) {
    await user.click(button('Bấm để ghi âm'))
    expect(await screen.findByText(/Giọng bạn khá bằng/)).toBeTruthy()
    expect(screen.getByText(/không phải điểm phát âm/)).toBeTruthy()
    await user.click(button('Tiếp'))
  }
  expect(decode).toHaveBeenCalledTimes(8)
  expect(screen.getByText(/giọng đi đúng hướng 2\/8 âm/)).toBeTruthy()
  expect(screen.getByText('Nên nói lại các âm này')).toBeTruthy()
})

test('tập nói thanh: máy không nghe rõ thì chỉ cách nói lại, không tính là sai', async () => {
  const { user } = openApp('/luyen-thanh', EMPTY, { recorder, voice: { decode: () => Promise.resolve(null) } })
  await user.click(button(/^Tập nói bốn thanh/))
  await user.click(button('Bấm để ghi âm'))
  expect(await screen.findByText('Chưa nghe rõ giọng bạn')).toBeTruthy()
  await user.click(button('Tiếp'))
  for (let index = 1; index < 8; index++) await user.click(button('Bỏ qua âm này'))
  expect(screen.getByText(/nói xong cả lượt/)).toBeTruthy()
  expect(screen.queryByText('Nên nói lại các âm này')).toBeNull()
})

test('tập nói thanh: đo xong muộn, đã sang âm kế thì không hiện nhầm kết quả', async () => {
  const waiting: ((samples: Float32Array) => void)[] = []
  const decode = () => new Promise<Float32Array>((resolve) => void waiting.push(resolve))
  const { user } = openApp('/luyen-thanh', EMPTY, { recorder, voice: { decode } })
  await user.click(button(/^Tập nói bốn thanh/))
  await user.click(button('Bấm để ghi âm'))
  await user.click(button('Bỏ qua âm này'))
  await act(async () => waiting[0](fakeVoice([200, 200])))
  expect(screen.getByText('2/8')).toBeTruthy()
  expect(screen.queryByText(/Giọng bạn/)).toBeNull()
  expect(button('Bỏ qua âm này')).toBeTruthy()
})
