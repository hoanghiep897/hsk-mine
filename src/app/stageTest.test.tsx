// @vitest-environment jsdom
import { screen } from '@testing-library/react'
import { expect, test } from 'vitest'
import { lessons, stages } from '../core/content/loadContent'
import { EMPTY, openApp, setUpBrowser } from './testApp'

setUpBrowser()

const [stage] = stages
const own = lessons.filter(({ id }) => stage.lessons.some((item) => item.id === id))
const phrases = own.flatMap((lesson) => lesson.phrases)
const button = (name: string | RegExp) => screen.getByRole('button', { name })
type App = ReturnType<typeof openApp>

/** Làm hết bài, cố ý sai `wrongCount` câu đầu. */
async function takeTest({ user, play }: App, wrongCount: number) {
  await user.click(button('Bắt đầu'))
  for (let index = 0; index < 12; index += 1) {
    const isListening = screen.queryByText('Câu này nghĩa là gì?') !== null
    if (!isListening) await user.click(button('Tôi nói rồi'))
    const heard = play.mock.calls.at(-1)?.[0].hanzi
    const target = isListening ? phrases.find(({ hanzi }) => hanzi === heard)! : phrases.find(({ meaning }) => screen.queryByText(meaning) !== null)!
    const label = isListening ? target.meaning : target.pinyin
    const options = screen.getAllByRole('button').filter((item) => item.hasAttribute('data-choice'))
    await user.click(options.find((item) => (item.textContent === label) !== index < wrongCount)!)
    await user.click(button(/^(Tiếp|Xem kết quả)$/))
  }
}

test('đạt bài thử sức thì được bỏ qua các tập, thẻ ôn rải ra chứ không dồn', async () => {
  const app = openApp(`/thu-suc/${stage.id}`, EMPTY)
  await takeTest(app, 2)
  expect(screen.getByRole('heading', { name: 'Đạt! 10/12' })).toBeTruthy()
  expect(app.store.saveSettings).toHaveBeenCalledWith(expect.objectContaining({ passedStages: [stage.id] }))
  await app.user.click(button(`Bỏ qua ${own.length} tập này`))
  const cards = app.store.addCards.mock.calls.at(-1)![0] as { due: string }[]
  expect(cards).toHaveLength(phrases.length * 2)
  expect(cards.every(({ due }) => new Date(due) > new Date())).toBe(true)
  const perDay = Map.groupBy(cards, ({ due }) => due)
  expect(Math.max(...[...perDay.values()].map((day) => day.length))).toBe(12)
  expect(screen.getByRole('link', { name: `Thử phần sau: ${stages[1].title}` })).toBeTruthy()
  await app.user.click(screen.getByRole('link', { name: 'Quay lại' }))
  expect(screen.getAllByText(new RegExp(`Tập ${own.length + 1}:`)).length).toBeGreaterThan(0)
})

test('chưa đạt thì không bỏ qua được, xem lại câu sai rồi thử lại', async () => {
  const app = openApp(`/thu-suc/${stage.id}`, EMPTY)
  await takeTest(app, 3)
  expect(screen.getByRole('heading', { name: 'Đúng 9/12' })).toBeTruthy()
  expect(screen.queryByText('Xem lại 3 câu')).not.toBeNull()
  expect(screen.queryByRole('button', { name: /Bỏ qua/ })).toBeNull()
  await app.user.click(button('Thử lại'))
  expect(screen.queryByText('1/12')).not.toBeNull()
})

test('mã phần lạ thì về trang chủ', () => {
  openApp('/thu-suc/khong-co')
  expect(screen.getByRole('heading', { name: 'Nghe Nói' })).toBeTruthy()
})

test('chưa học gì thì trang chủ mời thử sức', async () => {
  const { user } = openApp('/')
  await user.click(screen.getByRole('link', { name: /Đã biết chút tiếng Trung/ }))
  expect(screen.getByRole('heading', { name: `Thử sức: ${stage.title}` })).toBeTruthy()
})

test('lần trước đã đạt mà chưa bỏ qua thì bỏ qua luôn được, không phải làm lại', async () => {
  const { user, store } = openApp(`/thu-suc/${stage.id}`, { ...EMPTY, settings: { ...EMPTY.settings, passedStages: [stage.id] } })
  await user.click(button(`Bỏ qua ${own.length} tập này`))
  expect(store.saveLesson).toHaveBeenCalledTimes(own.length)
  expect(screen.queryByRole('button', { name: /Bỏ qua/ })).toBeNull()
})
