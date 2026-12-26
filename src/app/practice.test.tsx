// @vitest-environment jsdom
import { act, cleanup, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, test, vi } from 'vitest'
import { lessons, overheard, situations } from '../core/content/loadContent'
import { sayPrice } from '../core/practice/numbers'
import { PATH_PARTS } from '../core/progress/progress'
import type { Snapshot } from '../core/progress/backup'
import { createCards, REVIEW_ROUND } from '../core/srs/scheduler'
import { EMPTY, openApp, setUpBrowser } from './testApp'

setUpBrowser()

const button = (name: string | RegExp) => screen.getByRole('button', { name })
const has = (text: string | RegExp) => screen.queryByText(text) !== null
const phrases = lessons.flatMap((lesson) => lesson.phrases)
const yesterday = new Date(Date.now() - 86_400_000)

/** Người đã xong một số tập đầu. */
const afterEpisodes = (count: number): Snapshot => ({
  ...EMPTY,
  cards: createCards(lessons.slice(0, count).flatMap((lesson) => lesson.phrases.map((phrase) => phrase.id)), yesterday),
  lessons: lessons.slice(0, count).map((lesson) => ({ lessonId: lesson.id, done: [...PATH_PARTS] })),
})

test('nghe giá tiền: gõ đúng được tính điểm, gõ sai thì hiện đáp án', async () => {
  const { user, play } = openApp('/nghe-so')
  await user.click(button(/Nghe giá tiền/))
  const priceOf = () => {
    const { hanzi } = play.mock.calls.at(-1)![0]
    return [...Array(101).keys(), 200, 300, 400, 500, 600, 700, 800, 900].slice(1).map(sayPrice).find((item) => item.hanzi === hanzi)!
  }
  const type = async (digits: string) => {
    const keypad = within(screen.getByRole('group', { name: 'Bàn phím số' }))
    for (const digit of digits) await user.click(keypad.getByRole('button', { name: digit }))
    await user.click(button('Kiểm tra'))
  }
  const first = priceOf()
  const wrong = first.answer === '1' ? '2' : '1'
  await type(wrong)
  expect(has(`Bạn trả lời ${wrong}`)).toBe(true)
  expect(has(first.meaning)).toBe(true)
  await user.click(button('Tiếp'))
  for (let index = 1; index < 10; index++) {
    await type(priceOf().answer)
    expect(has('Đúng rồi!')).toBe(true)
    await user.click(button(index === 9 ? 'Xem kết quả' : 'Tiếp'))
  }
  expect(has('Đúng 9/10')).toBe(true)
  expect(has('Nghe lại 1 câu')).toBe(true)
  expect(has(first.pinyin)).toBe(true)
}, 15_000)

test('nghe giờ: chọn một trong bốn đáp án', async () => {
  const { user } = openApp('/nghe-so')
  await user.click(button(/Nghe giờ/))
  const options = within(screen.getByRole('main')).getAllByRole('button', { name: /^\d+:\d\d$/ })
  expect(options).toHaveLength(4)
  await user.click(options[0])
  expect(button('Tiếp')).toBeTruthy()
})

test('tình huống: chọn sai được báo nghĩa và mất điểm câu đó, chơi hết thì có kết quả', async () => {
  const { user } = openApp('/tinh-huong', afterEpisodes(2))
  await user.click(button('Bắt đầu'))
  for (let index = 0; index < 8; index++) {
    const { phrase } = situations.find((item) => has(item.text))!
    const target = phrases.find((item) => item.id === phrase)!
    expect(screen.queryByRole('button', { name: target.pinyin })).toBeNull()
    await user.click(button('Tôi nói rồi'))
    if (index === 0) {
      const wrong = screen.getAllByRole('button').find((item) => phrases.some((other) => other.pinyin === item.textContent && other !== target))!
      await user.click(wrong)
      expect(has(/Câu vừa chọn nghĩa là/)).toBe(true)
    }
    await user.click(button(target.pinyin))
    await user.click(button(index === 7 ? 'Xem kết quả' : 'Tiếp'))
  }
  expect(has('Đúng 7/8')).toBe(true)
  expect(has('Nói lại 1 câu')).toBe(true)
}, 15_000)

test('tình huống: người mới được mời vào học', () => {
  openApp('/tinh-huong')
  expect(screen.getByRole('link', { name: 'Vào học' })).toBeTruthy()
})

test('ôn nhiều thẻ thì chia lượt, xong lượt thì mời ôn tiếp', async () => {
  const { user } = openApp('/on-tap', afterEpisodes(2))
  for (let index = 0; index < REVIEW_ROUND; index++) {
    await user.click(button('Xem đáp án'))
    await user.click(button(/^Dễ/))
  }
  expect(has(`Xong ${REVIEW_ROUND} lượt ôn`)).toBe(true)
  expect(has(/Còn 20 thẻ/)).toBe(true)
  await user.click(button('Ôn tiếp'))
  expect(button('Xem đáp án')).toBeTruthy()
}, 15_000)

test('đổi vai: người học nói lời của Lan', async () => {
  const { user, play } = openApp('/bai/chao-hoi/hoi-thoai', afterEpisodes(1))
  const { lines } = lessons[0].dialogue
  await user.click(button('Đổi vai'))
  expect(play).not.toHaveBeenCalled()
  await user.click(button(lines[0].pinyin))
  await user.click(button('Tôi nói rồi'))
  expect(play.mock.lastCall?.[0]).toBe(lines[1])
})

test('học hết truyện: trang chủ vẫn có một việc chính để làm', () => {
  openApp('/', afterEpisodes(lessons.length))
  expect(has('Bạn đã đi hết câu chuyện')).toBe(true)
  expect(screen.getAllByRole('link', { name: 'Ôn 20 thẻ' })[0].getAttribute('href')).toBe('#/on-tap')
})

test('album: tập đã xong và cột mốc đã đạt', () => {
  openApp('/album', afterEpisodes(1))
  expect(screen.getAllByText('Chưa xong')).toHaveLength(lessons.length - 1)
  expect(screen.getAllByText('Đã đạt')).toHaveLength(2)
})

test('ghép câu: câu chưa trơn gặp lại một lần cuối lượt, kết quả đếm câu nói được ngay', async () => {
  const { user, play, store } = openApp('/ghep-cau', afterEpisodes(1))
  await user.click(button('Bắt đầu'))
  // Tập 1 mở một khung với 5 từ.
  for (let index = 0; index < 6; index++) {
    await user.click(button('Xem câu mẫu'))
    expect(play.mock.lastCall?.[0].hanzi).toMatch(/^我是.+。$/)
    await user.click(button(index === 0 ? 'Chưa trơn' : 'Nói được'))
  }
  expect(has('Nói được 4/5 câu mới')).toBe(true)
  expect(store.saveSettings).toHaveBeenCalledWith(expect.objectContaining({ today: expect.objectContaining({ done: ['choi'] }) }))
})

test('ghép câu: người mới được dẫn về học trước', () => {
  openApp('/ghep-cau')
  expect(has('Học xong tập 1 là có câu để ghép.')).toBe(true)
  expect(screen.getByRole('link', { name: 'Vào học' })).toBeTruthy()
})

test('nghe lén: phát lần lượt cả đoạn, không hiện chữ cho tới khi trả lời xong', async () => {
  vi.useFakeTimers({ shouldAdvanceTime: true })
  const { play, store } = openApp('/nghe-len', afterEpisodes(1))
  const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
  const [{ title, lines, questions }] = overheard
  expect(has('Học xong tập 2 để mở đoạn này')).toBe(true)
  await user.click(button(new RegExp(title)))
  await act(() => vi.advanceTimersByTimeAsync(3_000))
  expect(play.mock.calls.map(([clip]) => clip)).toEqual(lines)
  expect(has(lines[0].pinyin)).toBe(false)
  await user.click(button('Trả lời câu hỏi'))
  await user.click(button(questions[0].wrong[0]))
  await user.click(button('Tiếp'))
  await user.click(button(questions[1].answer))
  await user.click(button('Xem lời thoại'))
  expect(screen.getByRole('heading', { name: 'Đúng 1/2' })).toBeTruthy()
  expect(has(lines[0].pinyin)).toBe(true)
  expect(store.addDay).toHaveBeenCalled()

  // Có chữ rồi thì nghe liền cả đoạn để dò theo.
  play.mockClear()
  await user.click(button('Nghe cả đoạn'))
  await act(() => vi.advanceTimersByTimeAsync(3_000))
  expect(play.mock.calls.map(([clip]) => clip)).toEqual(lines)

  // Nói đuổi: nghe từng câu, mỗi câu chừa một khoảng để nói.
  play.mockClear()
  await user.click(button('Nói đuổi'))
  expect(play).toHaveBeenCalledTimes(1)
  expect(await screen.findByText('Bạn nói theo')).toBeTruthy()
  await user.click(button('Tạm dừng'))
  await act(() => vi.advanceTimersByTimeAsync(5_000))
  expect(play).toHaveBeenCalledTimes(1)
  await user.click(button('Nói tiếp'))
  await act(() => vi.advanceTimersByTimeAsync(2_100 * lines.length))
  expect(has('Bạn nói hết cả đoạn rồi!')).toBe(true)
  await user.click(button('Xong'))
  expect(has('Đã nghe')).toBe(true)
})

test('câu hay quên nằm đầu sổ câu và nghe liên tục riêng được', async () => {
  const learned = afterEpisodes(1)
  const [first, second] = lessons[0].phrases
  const cards = learned.cards.map((card) => ({
    ...card,
    lapses: card.phraseId === first.id ? 1 : card.phraseId === second.id ? 3 : 0,
  }))
  const { user, play } = openApp('/so-cau', { ...learned, cards })
  const section = screen.getByRole('heading', { name: 'Câu hay quên' }).closest('section')!
  expect(within(section).getAllByRole('listitem').map((row) => row.textContent)).toEqual([
    expect.stringContaining(second.meaning),
    expect.stringContaining(first.meaning),
  ])
  await user.click(within(section).getByRole('link', { name: 'Nghe 2 câu này liên tục' }))
  await user.click(button('Phát'))
  expect([first.id, second.id]).toContain((play.mock.calls[0][0] as { id?: string }).id)
})

test('sổ câu: chạm một câu thì nghe chậm được và đưa máy cho người khác xem được', async () => {
  const { user, play } = openApp('/so-cau', { ...EMPTY, settings: { ...EMPTY.settings, showHanzi: false } })
  await user.type(screen.getByRole('searchbox'), 'wc')
  await user.click(button(/Nhà vệ sinh ở đâu/))
  await user.click(button('Nghe chậm'))
  expect(play.mock.lastCall?.[1]).toBe('slow')
  await user.click(button('Đưa họ xem'))
  const card = within(screen.getByRole('dialog'))
  expect(card.getByText(phrases.find((phrase) => phrase.meaning === 'Nhà vệ sinh ở đâu?')!.hanzi)).toBeTruthy()
  await user.click(card.getByRole('button', { name: 'Đóng' }))
  expect(screen.queryByRole('dialog')).toBeNull()
})

test.each([['tiền bao nhiêu', /Bao nhiêu tiền/], ['khach san', /Tôi đã đặt phòng/], ['bác sĩ tôi là', /Tôi là bác sĩ/]])(
  'sổ câu: gõ "%s" thì ra câu cần tìm',
  async (query, expected) => {
    const { user } = openApp('/so-cau')
    await user.type(screen.getByRole('searchbox'), query)
    expect(screen.getAllByRole('button', { name: expected }).length).toBeGreaterThan(0)
  },
)

test('đóng vai dở rồi mở lại app: nói tiếp từ đúng câu, đúng cách đang chơi', async () => {
  const path = '/bai/chao-hoi/hoi-thoai'
  const { lines } = lessons[0].dialogue
  const first = openApp(path)
  await first.user.click(button(/Khó hơn/))
  await first.user.click(button('Tiếp'))
  cleanup()

  const { user } = openApp(path)
  await user.click(button(`Nói tiếp từ câu 2/${lines.length}`))
  expect(has(lines[0].pinyin)).toBe(true)
  expect(button('Xem câu mẫu')).toBeTruthy()
  for (let index = 1; index < lines.length; index++) await user.click(button(/^(Tiếp|Tôi nói rồi)$/))
  cleanup()

  // Đóng hết đoạn thì không còn gì dở.
  openApp(path)
  expect(screen.queryByRole('button', { name: /Nói tiếp từ câu/ })).toBeNull()
})

test.each(['{hỏng', JSON.stringify({ savedAt: Date.now(), index: 99, mode: 'chon', isSwapped: false }), JSON.stringify({ savedAt: 0, index: 1, mode: 'chon', isSwapped: false })])(
  'đóng vai: bản lưu hỏng, quá dài hoặc quá cũ thì bỏ qua (%s)',
  (saved) => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    localStorage.setItem('nghe-noi:hoi-thoai-do:chao-hoi', saved)
    openApp('/bai/chao-hoi/hoi-thoai')
    expect(screen.queryByRole('button', { name: /Nói tiếp từ câu/ })).toBeNull()
    expect(button(/Bắt đầu, có gợi ý/)).toBeTruthy()
    warn.mockRestore()
  },
)

test('sổ câu gập theo chủ đề, đang tìm thì mở hết', async () => {
  const { user } = openApp('/so-cau')
  expect(document.querySelectorAll('details')).toHaveLength(lessons.length)
  expect(document.querySelectorAll('details[open]')).toHaveLength(0)
  await user.type(screen.getByRole('searchbox'), 'xin')
  expect(document.querySelectorAll('details')).toHaveLength(0)
})

test('ghim câu thì nằm đầu sổ, kể cả câu ghép; bỏ ghim thì hết', async () => {
  const { user, store } = openApp('/so-cau')
  await user.type(screen.getByRole('searchbox'), 'nha ve sinh')
  await user.click(screen.getAllByRole('button', { name: /Nhà vệ sinh/ })[0])
  await user.click(screen.getByRole('button', { name: 'Ghim lên đầu sổ' }))
  await user.clear(screen.getByRole('searchbox'))
  const section = within(screen.getByRole('heading', { name: 'Câu đã ghim' }).closest('section')!)
  expect(store.saveSettings).toHaveBeenLastCalledWith(expect.objectContaining({ pinned: [expect.any(String)] }))
  await user.click(section.getByRole('button', { name: /Nhà vệ sinh/ }))
  await user.click(section.getByRole('button', { name: 'Bỏ ghim' }))
  expect(screen.queryByRole('heading', { name: 'Câu đã ghim' })).toBeNull()
})
