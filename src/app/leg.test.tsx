// @vitest-environment jsdom
import { act, cleanup, screen, within } from '@testing-library/react'
import userEvent, { type UserEvent } from '@testing-library/user-event'
import { expect, test, vi } from 'vitest'
import { findEpisode, findLesson, lessons, toneSets } from '../core/content/loadContent'
import { wordTiles } from '../core/practice/leg'
import { DEFAULT_SETTINGS, type Snapshot } from '../core/progress/backup'
import { createCards, previewIntervals } from '../core/srs/scheduler'
import { TONE_NAMES } from '../ui/Pinyin'
import { toneOf } from '../core/content/pinyin'
import { toneHint } from '../core/practice/toneMix'
import { EMPTY, openApp, setUpBrowser } from './testApp'

const lesson = findLesson('chao-hoi')!
const leg = findEpisode(lesson.id).legs[0]
const phrases = lessons.flatMap((item) => item.phrases)
const sounds = toneSets.flatMap((set) => set.sounds)

setUpBrowser()

const button = (name: string | RegExp) => screen.getByRole('button', { name })
const has = (text: string | RegExp) => screen.queryByText(text) !== null
type Play = ReturnType<typeof openApp>['play']
const lastHanzi = (play: Play) => play.mock.calls.at(-1)![0].hanzi

/** Trả lời đúng bước đang hiện. isWrong: cố ý chọn sai ở bước nghe. */
async function answerStep(user: UserEvent, play: Play, isWrong = false) {
  if (has(/^Câu (mới|đã học)$/)) {
    const target = phrases.find((phrase) => phrase.hanzi === lastHanzi(play))!
    await user.click(button(target.meaning))
  } else if (has(/vừa nghe thấy gì/) || has(/Nhớ câu cũ/)) {
    const target = phrases.find((phrase) => phrase.hanzi === lastHanzi(play))!
    const options = within(screen.getByRole('main')).getAllByRole('button').filter((item) => phrases.some((phrase) => phrase.meaning === item.textContent))
    await user.click(options.find((item) => (item.textContent === target.meaning) !== isWrong)!)
  } else if (has(/thanh mấy/)) {
    const target = sounds.find((sound) => sound.hanzi === lastHanzi(play))!
    await user.click(button(TONE_NAMES[toneOf(target.pinyin)]))
  } else if (has(/xếp lại câu/)) {
    const target = phrases.find((phrase) => phrase.hanzi === lastHanzi(play))!
    for (const word of wordTiles(target.pinyin)) {
      await user.click(screen.getAllByRole('button', { name: word }).find((item) => !item.closest('[role=group]') && !(item as HTMLButtonElement).disabled)!)
    }
    await user.click(button('Kiểm tra'))
    expect(has('Chuẩn từng từ!')).toBe(true)
  } else if (has('Nối câu với nghĩa')) {
    const [left] = within(screen.getByRole('main')).getAllByRole('list')
    for (const item of within(left).getAllByRole('button')) {
      const target = phrases.find((phrase) => phrase.pinyin === item.textContent)!
      await user.click(button(target.pinyin))
      await user.click(button(target.meaning))
    }
  }
  const next = ['Tiếp', 'Đã hiểu', 'Tôi nói rồi', 'Bắt đầu'].map((name) => screen.queryByRole('button', { name })).find(Boolean)
  await user.click(next!)
}

async function finish(user: UserEvent, play: Play, wrongTimes = 0) {
  let wrongLeft = wrongTimes
  for (let step = 0; step < 60 && !has(/Bạn vừa (học|ôn lại)/); step++) {
    const isWrong = wrongLeft > 0 && has(/vừa nghe thấy gì/)
    if (isWrong) wrongLeft -= 1
    await answerStep(user, play, isWrong)
  }
}

test('học hết chặng đầu: lưu tiến độ, thẻ ôn hẹn sang hôm sau, dẫn tới chặng kế', async () => {
  const { user, play, store, effects } = openApp('/bai/chao-hoi/chang/1')
  await finish(user, play)
  expect(has('Không sai câu nào!')).toBe(true)
  expect(store.saveLesson).toHaveBeenCalledWith({ lessonId: 'chao-hoi', done: ['chang-1'] })
  const cards = store.addCards.mock.calls[0][0] as Snapshot['cards']
  expect(new Set(cards.map((card) => card.phraseId))).toEqual(new Set(leg.phrases))
  expect(cards.every((card) => card.due > new Date().toISOString())).toBe(true)
  // Hôm sau bấm Nhớ thì thẻ giãn ra nhiều ngày, không bị hỏi lại ngay trong ngày.
  expect(previewIntervals(cards[0], new Date(cards[0].due)).nho).toMatch(/ngày$/)
  expect(screen.getByRole('link', { name: 'Tiếp: Hỏi thăm' })).toBeTruthy()
  expect(effects.play).toHaveBeenLastCalledWith('xong')
}, 15_000)

test('trả lời sai thì gặp lại câu đó cuối chặng và thẻ tới hạn ngay', async () => {
  const { user, play, store } = openApp('/bai/chao-hoi/chang/1')
  await finish(user, play, 1)
  expect(has('Tốt lắm!')).toBe(true)
  const cards = store.addCards.mock.calls[0][0] as Snapshot['cards']
  const dueNow = new Set(cards.filter((card) => card.due <= new Date().toISOString()).map((card) => card.phraseId))
  expect(dueNow.size).toBe(1)
}, 15_000)

test('bấm Không tiện nói thì không gặp bước nói nữa', async () => {
  const { user, play } = openApp('/bai/chao-hoi/chang/1')
  await answerStep(user, play)
  await answerStep(user, play)
  await user.click(button('Không tiện nói'))
  for (let step = 0; step < 60 && !has(/Bạn vừa học/); step++) {
    expect(has('Nói to theo mẫu') || has('Tự nhớ rồi nói')).toBe(false)
    await answerStep(user, play)
  }
  expect(has(/Bạn vừa học/)).toBe(true)
}, 15_000)

test('học lại chặng cũ thì không gọi đó là câu mới', async () => {
  const { user, play } = openApp('/bai/chao-hoi/chang/1', { ...EMPTY, cards: createCards(leg.phrases, new Date()) })
  for (let step = 0; step < 5 && !has('Câu đã học'); step++) await answerStep(user, play)
  expect(has('Câu đã học')).toBe(true)
  expect(has('Câu mới')).toBe(false)
  const target = phrases.find((phrase) => phrase.hanzi === lastHanzi(play))!
  await user.click(button(target.meaning))
  expect(has('Bạn vẫn nhớ!')).toBe(true)
})

test('thoát giữa chặng thì hỏi lại', async () => {
  const { user } = openApp('/bai/chao-hoi/chang/1')
  await user.click(button('Bắt đầu'))
  await user.click(button('Đóng'))
  expect(has('Dừng ở đây?')).toBe(true)
  await user.click(button('Học tiếp'))
  expect(has('Dừng ở đây?')).toBe(false)
})

test('thoát ra rồi quay lại thì học tiếp từ chỗ cũ', async () => {
  const { user, play } = openApp('/bai/chao-hoi/chang/1')
  for (let step = 0; step < 3; step++) await answerStep(user, play)
  expect(has('Mẹo nhỏ')).toBe(true)
  await user.click(button('Đóng'))
  await user.click(button('Thoát'))
  await user.click(screen.getByRole('link', { name: /Lời chào đầu tiên/ }))
  expect(has('Mẹo nhỏ')).toBe(true)
})

test('tải lại trang giữa chặng thì trang chủ báo đang dở và học tiếp từ chỗ cũ', async () => {
  const first = openApp('/bai/chao-hoi/chang/1')
  for (let step = 0; step < 3; step++) await answerStep(first.user, first.play)
  cleanup()
  const { user, play } = openApp('/')
  expect(has(/Còn \d+ bước/)).toBe(true)
  await user.click(screen.getByRole('link', { name: /Học tiếp/ }))
  expect(has('Mẹo nhỏ')).toBe(true)
  for (let step = 0; step < 60 && !has(/Bạn vừa học/); step++) await answerStep(user, play)
  expect(has(/Bạn vừa học/)).toBe(true)
  expect(localStorage.length).toBe(0)
}, 15_000)

test('tắt âm báo thì không kêu', async () => {
  const { user, play, effects } = openApp('/bai/chao-hoi/chang/1', { ...EMPTY, settings: { ...DEFAULT_SETTINGS, sounds: false } })
  for (let step = 0; step < 8; step++) await answerStep(user, play)
  expect(effects.play).not.toHaveBeenCalled()
})

test('chặng không tồn tại thì báo rõ', () => {
  openApp('/bai/chao-hoi/chang/9')
  expect(has('Không có chặng này')).toBe(true)
})

test('trang chủ: người mới thấy một nút Bắt đầu dẫn vào chặng 1', () => {
  openApp('/')
  expect(screen.getByRole('link', { name: /^Bắt đầu/ }).getAttribute('href')).toBe('#/bai/chao-hoi/chang/1')
  expect(has(/thẻ cần ôn/)).toBe(false)
})

test('sổ câu: tìm không dấu rồi chạm để nghe', async () => {
  const { user, play } = openApp('/so-cau')
  await user.type(screen.getByRole('searchbox'), 'dat qua')
  await user.click(button(/Tài guì le/))
  expect(lastHanzi(play)).toBe('太贵了！')
  await user.clear(screen.getByRole('searchbox'))
  await user.type(screen.getByRole('searchbox'), 'zzz')
  expect(has(/Không có câu nào khớp/)).toBe(true)
})

const learned = (): Snapshot => ({ ...EMPTY, cards: createCards(lesson.phrases.map((phrase) => phrase.id), new Date()) })

test('nghe liên tục: giấu nghĩa ở lần đọc đầu, hiện ở lần sau', async () => {
  vi.useFakeTimers({ shouldAdvanceTime: true })
  const { play, keepOn } = openApp('/nghe-lien-tuc', learned())
  const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
  await user.click(button('Phát'))
  const first = phrases.find((phrase) => phrase.hanzi === lastHanzi(play))!
  expect(has(first.meaning)).toBe(false)
  await act(() => vi.advanceTimersByTimeAsync(2600))
  expect(has(first.meaning)).toBe(true)
  await act(() => vi.advanceTimersByTimeAsync(1600))
  expect(lastHanzi(play)).not.toBe(first.hanzi)
  expect(keepOn).toHaveBeenCalledOnce()
  await user.click(button('Tạm dừng'))
  const calls = play.mock.calls.length
  await act(() => vi.advanceTimersByTimeAsync(10_000))
  expect(play.mock.calls.length).toBe(calls)
})

test('thử thách: hết giờ thì chốt điểm và lưu kỷ lục', async () => {
  vi.useFakeTimers({ shouldAdvanceTime: true })
  const { play, store } = openApp('/thu-thach', learned())
  const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
  await user.click(button('Bắt đầu'))
  for (let round = 0; round < 3; round++) {
    await user.click(button(phrases.find((phrase) => phrase.hanzi === lastHanzi(play))!.meaning))
  }
  await act(() => vi.advanceTimersByTimeAsync(61_000))
  expect(await screen.findByText('Kỷ lục mới!')).toBeTruthy()
  expect(store.saveSettings).toHaveBeenCalledWith({ ...DEFAULT_SETTINGS, bestSprint: 3 })
})

test('thử thách: máy không đọc được thì đồng hồ đứng yên', async () => {
  vi.useFakeTimers({ shouldAdvanceTime: true })
  const { play } = openApp('/thu-thach', learned())
  play.mockResolvedValue({ status: 'failed', reason: 'no-voice' })
  const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
  await user.click(button('Bắt đầu'))
  await act(() => vi.advanceTimersByTimeAsync(20_000))
  expect(has('Máy chưa có giọng tiếng Trung')).toBe(true)
  expect(Number.parseInt(screen.getByRole('timer').textContent, 10)).toBeGreaterThanOrEqual(59)
})

test('thử thách: chưa đủ câu thì nói cần học thêm', () => {
  openApp('/thu-thach')
  expect(has(/Cần học ít nhất 6 câu/)).toBe(true)
})

test('chặng có bước xếp câu: học hết tới cuối', async () => {
  const { user, play } = openApp('/bai/chao-hoi/chang/2', learned())
  await finish(user, play)
  expect(has('Không sai câu nào!')).toBe(true)
}, 15_000)

test('luyện tập: báo số thẻ cần ôn và dẫn tới thử thách', async () => {
  const { user } = openApp('/luyen-tap', learned())
  expect(has(`${learned().cards.length} thẻ cần ôn`)).toBe(true)
  await user.click(screen.getByRole('link', { name: /Thử thách 60 giây/ }))
  expect(button('Bắt đầu')).toBeTruthy()
})

test('chặng đầu tiên cho nghe thử và chỉ cách khi máy im tiếng, các chặng sau thì không', async () => {
  const { user, play } = openApp('/bai/chao-hoi/chang/1')
  await user.click(await screen.findByRole('button', { name: 'Bật tiếng, nghe thử' }))
  expect(play).toHaveBeenCalledTimes(1)
  expect(screen.getByText('Không nghe thấy gì?')).toBeTruthy()
  cleanup()
  openApp('/bai/chao-hoi/chang/2', { ...EMPTY, cards: createCards(['l01-xin-chao'], new Date()) })
  expect(await screen.findByRole('button', { name: 'Bắt đầu' })).toBeTruthy()
  expect(screen.queryByText('Không nghe thấy gì?')).toBeNull()
})

test('nghe liên tục, tập nói: đọc nghĩa Việt, chờ người học nói, rồi mới đọc câu Trung', async () => {
  vi.useFakeTimers({ shouldAdvanceTime: true })
  const { play, playMeaning, store } = openApp('/nghe-lien-tuc', learned())
  const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
  await user.click(screen.getByRole('radio', { name: 'Tập nói' }))
  expect(store.saveSettings.mock.lastCall?.[0]).toMatchObject({ nonstop: 'noi' })
  await user.click(button('Phát'))
  const asked = phrases.find((phrase) => phrase.meaning === playMeaning.mock.lastCall?.[0])!
  expect(has(asked.meaning)).toBe(true)
  await act(() => vi.advanceTimersByTimeAsync(1500))
  expect(play).not.toHaveBeenCalled()
  await act(() => vi.advanceTimersByTimeAsync(1000 + asked.hanzi.length * 350))
  expect(lastHanzi(play)).toBe(asked.hanzi)
})

test('nghe liên tục, tắt đọc nghĩa thì chỉ còn tiếng Trung', async () => {
  vi.useFakeTimers({ shouldAdvanceTime: true })
  const { play, playMeaning } = openApp('/nghe-lien-tuc', learned())
  const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
  await user.click(screen.getByRole('switch', { name: /Đọc cả nghĩa/ }))
  await user.click(button('Phát'))
  await act(() => vi.advanceTimersByTimeAsync(2600))
  expect(play).toHaveBeenCalledTimes(2)
  expect(playMeaning).not.toHaveBeenCalled()
})

test('chặng có câu hỏi thanh: chọn sai thì được mách cách phân biệt và nghe so sánh hai âm', async () => {
  const { user, play } = openApp('/bai/chao-hoi/chang/1')
  for (let step = 0; step < 60 && !has(/thanh mấy/); step++) await answerStep(user, play)
  const target = sounds.find((sound) => sound.hanzi === lastHanzi(play))!
  const wrongTone = ([1, 2, 3, 4] as const).find((tone) => tone !== toneOf(target.pinyin) && screen.queryByRole('button', { name: TONE_NAMES[tone] }))!
  const wrong = toneSets.find((set) => set.sounds.includes(target))!.sounds.find((sound) => toneOf(sound.pinyin) === wrongTone)!
  await user.click(button(TONE_NAMES[wrongTone]))
  expect(has(toneHint([toneOf(target.pinyin), wrongTone])!)).toBe(true)
  await user.click(button(wrong.pinyin))
  expect(lastHanzi(play)).toBe(wrong.hanzi)
  await user.click(button(target.pinyin))
  expect(lastHanzi(play)).toBe(target.hanzi)
})

test('nghe nhầm câu thì nghe được cả câu đúng lẫn câu vừa chọn', async () => {
  const { user, play } = openApp('/bai/chao-hoi/chang/1')
  for (let step = 0; step < 60 && !has(/vừa nghe thấy gì/); step++) await answerStep(user, play)
  const target = lastHanzi(play)
  const wrong = lesson.phrases.find((phrase) => phrase.hanzi !== target && screen.queryByRole('button', { name: phrase.meaning }))!
  await user.click(button(wrong.meaning))
  expect(has('Câu bạn chọn nghe thế này:')).toBe(true)
  await user.click(button(new RegExp(wrong.hanzi)))
  expect(lastHanzi(play)).toBe(wrong.hanzi)
  await user.click(button('Nghe'))
  expect(lastHanzi(play)).toBe(target)
})
