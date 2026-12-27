// @vitest-environment jsdom
import { screen } from '@testing-library/react'
import { expect, test } from 'vitest'
import { letterRules, lessons } from '../core/content/loadContent'
import { openApp, setUpBrowser } from './testApp'

setUpBrowser()

test('từ Luyện tập mở được bảng cách đọc phiên âm, chạm ví dụ thì nghe', async () => {
  const { user, play } = openApp('/luyen-tap')
  await user.click(screen.getByRole('link', { name: /Cách đọc phiên âm/ }))
  for (const { letters } of letterRules) expect(screen.getByRole('heading', { name: letters })).toBeTruthy()
  await user.click(screen.getByRole('heading', { name: 'u sau j, q, x, y' }))
  await user.click(screen.getByRole('button', { name: /qùguo/ }))
  expect(play.mock.calls.at(-1)![0]).toMatchObject({ hanzi: '去过' })
})

test('câu mới có nhắc chữ dễ đọc sai, gập sẵn', async () => {
  const [lesson] = lessons
  const { user } = openApp(`/bai/${lesson.id}/hoc`)
  for (let tip = 0; tip < lesson.intro.length; tip++) await user.click(screen.getByRole('button', { name: 'Tiếp' }))
  expect(screen.getByText('Chữ dễ đọc sai').closest('details')!.open).toBe(false)
  await user.click(screen.getByText('Chữ dễ đọc sai'))
  expect(screen.getByText('“kh” nhẹ')).toBeTruthy()
})
