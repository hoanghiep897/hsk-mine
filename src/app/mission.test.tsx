// @vitest-environment jsdom
import { screen } from '@testing-library/react'
import { expect, test } from 'vitest'
import { lessons, lineIndex, missions } from '../core/content/loadContent'
import { findLine } from '../core/practice/missions'
import { DEFAULT_SETTINGS, type Snapshot } from '../core/progress/backup'
import { createCards } from '../core/srs/scheduler'
import { EMPTY, openApp, setUpBrowser } from './testApp'

setUpBrowser()

const button = (name: string | RegExp) => screen.getByRole('button', { name })
const has = (text: string | RegExp) => screen.queryByText(text) !== null
const afterEpisodes = (count: number): Snapshot => ({
  ...EMPTY,
  cards: createCards(lessons.slice(0, count).flatMap((lesson) => lesson.phrases.map(({ id }) => id)), new Date(Date.now() - 86_400_000)),
})
const train = missions[0]

test('đi hết một chuyện: chọn ý, tự nói, nghe mẫu, rồi tới kết cục và được ghi nhớ', async () => {
  const { user, play, store } = openApp('/tu-xoay-xo', afterEpisodes(2))
  await user.click(button(new RegExp(train.title)))
  // Nghe trước, chưa hiện chữ.
  const [first, second] = train.steps
  expect(play.mock.calls.at(-1)![0].hanzi).toBe(findLine(lineIndex, first.them!).hanzi)
  expect(has(findLine(lineIndex, first.them!).pinyin)).toBe(false)

  const again = first.choices[1]
  await user.click(button(again.want))
  expect(has(findLine(lineIndex, again.say).meaning)).toBe(true)
  expect(has(findLine(lineIndex, again.say).pinyin)).toBe(false)
  await user.click(button('Tôi nói rồi'))
  expect(play.mock.calls.at(-1)![0].hanzi).toBe(findLine(lineIndex, again.say).hanzi)
  await user.click(button('Tôi chưa nhớ'))

  expect(play.mock.calls.at(-1)![0].hanzi).toBe(findLine(lineIndex, second.them!).hanzi)
  await user.click(button(second.choices[1].want))
  await user.click(button('Tôi nói rồi'))
  await user.click(button('Tôi nói đúng'))

  const end = train.ends.find(({ id }) => id === second.choices[1].to)!
  expect(screen.getByRole('heading', { name: end.title })).toBeTruthy()
  expect(has('Đã gặp 1/4 kết cục')).toBe(true)
  expect(has('Nói lại 1 câu')).toBe(true)
  expect(store.saveSettings).toHaveBeenCalledWith(expect.objectContaining({ endings: [`${train.id}/${end.id}`] }))

  await user.click(button('Chọn chuyện khác'))
  expect(has('Đã gặp 1/4 kết cục')).toBe(true)
})

test('đổi ý được trước khi nói, và thoát giữa chừng thì hỏi lại', async () => {
  const { user } = openApp('/tu-xoay-xo', afterEpisodes(2))
  await user.click(button(new RegExp(train.title)))
  const { choices } = train.steps[0]
  await user.click(button(choices[0].want))
  await user.click(button('Chọn cách khác'))
  await user.click(button(choices[1].want))
  await user.click(button('Tôi nói rồi'))
  await user.click(button('Tôi nói đúng'))
  await user.click(button('Đóng'))
  expect(has('Dừng ở đây?')).toBe(true)
})

test('nhờ nói lại thì người kia nói chậm', async () => {
  const { user, play } = openApp('/tu-xoay-xo', afterEpisodes(4))
  await user.click(button(/Bữa tối/))
  expect(play.mock.calls.at(-1)![1]).toBe('normal')
  await user.click(button('Nhờ cô ấy nói chậm'))
  await user.click(button('Tôi nói rồi'))
  await user.click(button('Tôi nói đúng'))
  expect(play.mock.calls.at(-1)![1]).toBe('slow')
})

test('chuyện chưa đủ câu thì chỉ hé tên chuyện kế tiếp', () => {
  openApp('/tu-xoay-xo', { ...afterEpisodes(2), settings: { ...DEFAULT_SETTINGS, endings: ['cu/khong-con'] } })
  expect(has(/Học xong tập 3 để mở/)).toBe(true)
  expect(has(/Mặc cả/)).toBe(false)
})
