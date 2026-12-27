// @vitest-environment jsdom
import { act, fireEvent, screen } from '@testing-library/react'
import { expect, test, vi } from 'vitest'
import { calls, lessons, lineIndex } from '../core/content/loadContent'
import { findLine } from '../core/practice/missions'
import { DEFAULT_SETTINGS, type Snapshot } from '../core/progress/backup'
import { dayKey } from '../core/progress/studyDay'
import { createCards } from '../core/srs/scheduler'
import { EMPTY, openApp, setUpBrowser } from './testApp'

setUpBrowser()

const button = (name: string | RegExp) => screen.getByRole('button', { name })
const has = (text: string | RegExp) => screen.queryByText(text) !== null
const afterEpisodes = (count: number): Snapshot => ({
  ...EMPTY,
  cards: createCards(lessons.slice(0, count).flatMap((lesson) => lesson.phrases.map(({ id }) => id)), new Date(Date.now() - 86_400_000)),
})
const first = calls[0]

test('nghe máy, đáp hết các lượt rồi cúp máy, xem lại chữ và ghi nhớ đã nghe', async () => {
  const { user, play, store, effects } = openApp('/cuoc-goi', afterEpisodes(3))
  expect(effects.play).toHaveBeenCalledWith('chuong')
  await user.click(button('Nghe máy'))
  for (const [index, { them, want, say }] of first.turns.entries()) {
    expect(play.mock.calls.at(-1)![0].hanzi).toBe(findLine(lineIndex, them).hanzi)
    expect(has(findLine(lineIndex, them).pinyin)).toBe(false)
    expect(has(want)).toBe(true)
    await user.click(button('Tôi nói rồi'))
    expect(play.mock.calls.at(-1)![0].hanzi).toBe(findLine(lineIndex, say).hanzi)
    await user.click(button(index === 0 ? 'Tôi chưa nhớ' : 'Tôi nói đúng'))
  }
  expect(has('Đã cúp máy')).toBe(true)
  expect(has('Nói lại 1 câu')).toBe(true)
  expect(has('Hai người đã nói gì')).toBe(true)
  expect(screen.queryByRole('button', { name: 'Nghe cuộc gọi khác' })).toBeNull()
  expect(store.saveSettings).toHaveBeenCalledWith(expect.objectContaining({ calls: [first.id], lastCallDay: dayKey(new Date()) }))
})

test('nghe xong câu mẫu mà không bấm gì thì tự sang lượt sau', async () => {
  vi.useFakeTimers()
  const { play } = openApp('/cuoc-goi', afterEpisodes(3))
  fireEvent.click(button('Nghe máy'))
  await act(async () => fireEvent.click(button('Tôi nói rồi')))
  await act(() => vi.advanceTimersByTimeAsync(3000))
  expect(has(first.turns[1].want)).toBe(true)
  expect(play.mock.calls.at(-1)![0].hanzi).toBe(findLine(lineIndex, first.turns[1].them).hanzi)
})

test('trang chủ báo có người gọi, bấm "Để sau" thì hôm nay thôi gọi', async () => {
  const { user, store } = openApp('/', afterEpisodes(3))
  await user.click(screen.getByRole('link', { name: /Tiểu Lan.*đang gọi cho bạn/ }))
  await user.click(button('Để sau'))
  expect(await screen.findByRole('heading', { name: 'Nghe Nói' })).toBeTruthy()
  expect(has('đang gọi cho bạn')).toBe(false)
  expect(store.saveSettings).toHaveBeenCalledWith(expect.objectContaining({ calls: [], lastCallDay: dayKey(new Date()) }))
})

test('còn cuộc chưa nghe thì mời nghe tiếp', async () => {
  const { user } = openApp('/cuoc-goi', { ...afterEpisodes(7), settings: { ...DEFAULT_SETTINGS, calls: calls.slice(1, 2).map(({ id }) => id) } })
  await user.click(button('Nghe máy'))
  for (let index = 0; index < first.turns.length; index += 1) {
    await user.click(button('Tôi nói rồi'))
    await user.click(button('Tôi nói đúng'))
  }
  await user.click(button('Nghe cuộc gọi khác'))
  expect(has(calls[2].caller.name)).toBe(true)
})

test('chưa học đủ thì nói rõ khi nào có người gọi', () => {
  openApp('/cuoc-goi', afterEpisodes(1))
  expect(has(/Học xong tập 3 là bắt đầu có người gọi/)).toBe(true)
})
