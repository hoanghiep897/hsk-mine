// @vitest-environment jsdom
import { act, cleanup, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, test, vi } from 'vitest'
import { lessons, messages, overheard, replies, situations } from '../core/content/loadContent'
import { CLOSE_ROUND } from '../core/practice/closeListening'
import { sayPrice } from '../core/practice/numbers'
import { PATTERN_ROUND } from '../core/practice/patterns'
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

test('luyện nghe trong bài: câu chọn sai được dời vào lượt ôn nghe sáng mai', async () => {
  const learner = afterEpisodes(1)
  const nextMonth = new Date(Date.now() + 30 * 86_400_000).toISOString()
  const { user, play, store } = openApp('/bai/chao-hoi/nghe', { ...learner, cards: learner.cards.map((card) => ({ ...card, due: nextMonth })) })
  const total = lessons[0].phrases.length
  const heard = () => lessons[0].phrases.find(({ hanzi }) => hanzi === play.mock.lastCall![0].hanzi)!
  const first = heard()
  for (let index = 0; index < total; index++) {
    const target = heard()
    const wrong = screen.getAllByRole('button').find((item) => lessons[0].phrases.some(({ meaning }) => meaning === item.textContent && meaning !== target.meaning))!
    await user.click(index === 0 ? wrong : button(target.meaning))
    await user.click(button('Tiếp'))
  }
  expect(has('Nghe lại 1 câu')).toBe(true)
  expect(has('Ngày mai ôn thẻ sẽ gặp lại.')).toBe(true)
  expect(store.saveCard.mock.calls.map(([card]) => card.id)).toEqual([`${first.id}:nghe`])
})

test('tình huống: câu sai được dời vào lượt ôn sáng mai', async () => {
  const learner = afterEpisodes(2)
  const nextMonth = new Date(Date.now() + 30 * 86_400_000).toISOString()
  const { user, store } = openApp('/tinh-huong', { ...learner, cards: learner.cards.map((card) => ({ ...card, due: nextMonth })) })
  await user.click(button('Bắt đầu'))
  const first = situations.find((item) => has(item.text))!
  for (let index = 0; index < 8; index++) {
    const { phrase } = situations.find((item) => has(item.text))!
    const target = phrases.find((item) => item.id === phrase)!
    await user.click(button('Tôi nói rồi'))
    if (index === 0) await user.click(screen.getAllByRole('button').find((item) => phrases.some((other) => other.pinyin === item.textContent && other !== target))!)
    await user.click(button(target.pinyin))
    await user.click(button(index === 7 ? 'Xem kết quả' : 'Tiếp'))
  }
  expect(has('Ngày mai ôn thẻ sẽ gặp lại.')).toBe(true)
  expect(store.saveCard.mock.calls.map(([card]) => card.id)).toEqual([`${first.phrase}:noi`])
  expect(new Date(store.saveCard.mock.calls[0][0].due).getTime() - Date.now()).toBeLessThan(2 * 86_400_000)
}, 15_000)

test('đáp ngay: nghe mà không thấy chữ, chọn đúng thì hiện cả hai câu, chơi hết có kết quả', async () => {
  const { user, play } = openApp('/dap-ngay', afterEpisodes(1))
  const lines = lessons[0].phrases.concat(lessons[0].dialogue.lines as never)
  const ids = new Set(lines.map(({ id }) => id))
  const total = replies.filter(({ prompt }) => ids.has(prompt)).length
  await user.click(button('Bắt đầu'))
  for (let index = 0; index < total; index++) {
    const heard = play.mock.calls.at(-1)![0]
    const { prompt, reply, wrong } = replies.find((item) => lines.find(({ id }) => id === item.prompt)?.hanzi === heard.hanzi)!
    const lineOf = (id: string) => lines.find((line) => line.id === id)!
    expect(has(lineOf(prompt).meaning)).toBe(false)
    await user.click(button('Tôi nói rồi'))
    if (index === 0) {
      await user.click(button(lineOf(wrong[0]).pinyin))
      expect(has(/Câu vừa chọn nghĩa là/)).toBe(true)
    }
    await user.click(button(lineOf(reply).pinyin))
    expect(has(lineOf(prompt).meaning)).toBe(true)
    await user.click(button(index === total - 1 ? 'Xem kết quả' : 'Tiếp'))
  }
  expect(has(`Đúng ${total - 1}/${total}`)).toBe(true)
  expect(has('Nói lại 1 câu')).toBe(true)
}, 15_000)

test('đáp ngay: người mới được mời vào học', () => {
  openApp('/dap-ngay')
  expect(screen.getByRole('link', { name: 'Vào học' })).toBeTruthy()
})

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
  expect(has(`Xong lượt này: ${REVIEW_ROUND} câu trả lời`)).toBe(true)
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
  // Tập 1 mở một khung, đủ từ cho cả lượt.
  for (let index = 0; index < PATTERN_ROUND + 1; index++) {
    await user.click(button('Xem câu mẫu'))
    expect(play.mock.lastCall?.[0].hanzi).toMatch(/^我是.+。$/)
    await user.click(button(index === 0 ? 'Chưa trơn' : 'Nói được'))
  }
  expect(has(`Nói được ${PATTERN_ROUND - 1}/${PATTERN_ROUND} câu mới`)).toBe(true)
  expect(has('Nói lại 1 câu')).toBe(true)
  expect(has('Câu còn vấp sẽ gặp lại ở lượt sau.')).toBe(true)
  const { said } = store.saveSettings.mock.lastCall![0]
  expect(Object.values(said).filter((state) => state === 'vap')).toHaveLength(1)
  expect(Object.values(said)).toHaveLength(PATTERN_ROUND)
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
  // Trả lời rồi thì chỉ ra câu có đáp án, chạm để nghe lại đúng câu đó.
  const source = lines.find(({ id }) => id === questions[0].line)!
  await user.click(button(new RegExp(source.pinyin.replace(/[?.]/g, '\\$&'))))
  expect(play.mock.lastCall?.[0]).toEqual(source)
  await user.click(button('Tiếp'))
  expect(has(source.pinyin)).toBe(false)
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
  // Mỗi bài một nhóm, thêm nhóm "Khi cần gấp".
  expect(document.querySelectorAll('details')).toHaveLength(lessons.length + 1)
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

test('tin nhắn thoại: nghe một người nói, nghe xong được đánh dấu riêng với đoạn hội thoại cùng tập', async () => {
  const { user } = openApp('/nghe-len', afterEpisodes(3))
  const { title, questions } = messages.find(({ lesson }) => lesson === lessons[2].id)!
  await user.click(button(new RegExp(title)))
  expect(has(/Nghe lấy giờ, chỗ/)).toBe(true)
  await user.click(button('Trả lời câu hỏi'))
  for (const { answer, text } of questions) {
    await user.click(button(answer))
    await user.click(button(text === questions.at(-1)!.text ? 'Xem lời thoại' : 'Tiếp'))
  }
  await user.click(button('Đóng'))
  // Đoạn đã nghe được gập lại ở cuối danh sách.
  expect(screen.getByText('Đã nghe').closest('details')?.textContent).toContain(title)
  expect(screen.getAllByRole('listitem').findLast((row) => row.querySelector('button'))?.textContent).toContain(title)
})

test('nghe lén: lọc theo loại, nghe xong thì mở thẳng đoạn chưa nghe kế tiếp cùng loại', async () => {
  const { user } = openApp('/nghe-len', afterEpisodes(12))
  await user.click(screen.getByRole('radio', { name: 'Loa' }))
  const kinds = messages.filter(({ kind, lesson }) => kind === 'loa' && lessons.some(({ id, order }) => id === lesson && order <= 12))
  const last = kinds.at(-1)!
  expect(screen.getAllByRole('button', { name: /^Tập \d+/ })).toHaveLength(kinds.length)
  await user.click(button(new RegExp(last.title)))
  await user.click(button('Trả lời câu hỏi'))
  for (const { answer } of last.questions) {
    await user.click(button(answer))
    await user.click(button(/^(Tiếp|Xem lời thoại)$/))
  }
  await user.click(button('Đoạn tiếp'))
  expect(screen.getByRole('heading', { name: kinds.at(-2)!.title })).toBeTruthy()
})

test('nghe liên tục, hội thoại: đọc liền các câu theo thứ tự, tập mới nhất trước', async () => {
  vi.useFakeTimers({ shouldAdvanceTime: true })
  const { play, playMeaning, store } = openApp('/nghe-lien-tuc', afterEpisodes(2))
  const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
  await user.click(screen.getByRole('radio', { name: 'Hội thoại' }))
  expect(store.saveSettings.mock.lastCall?.[0]).toMatchObject({ nonstop: 'thoai' })
  expect(has('2 đoạn đang chờ bạn')).toBe(true)
  await user.click(button('Phát'))
  const [first, second] = lessons[1].dialogue.lines
  expect(play.mock.calls.map(([clip]) => clip.hanzi)).toEqual([first.hanzi])
  // Hội thoại không đố, nên nghĩa hiện luôn.
  expect(has(first.meaning)).toBe(true)
  expect(has('Tập 2')).toBe(true)
  await act(() => vi.advanceTimersByTimeAsync(600))
  expect(playMeaning).toHaveBeenCalledWith(first.meaning)
  expect(play.mock.calls.map(([clip]) => clip.hanzi)).toEqual([first.hanzi, second.hanzi])

  await user.click(button('Đoạn sau'))
  expect(play.mock.lastCall?.[0].hanzi).toBe(lessons[0].dialogue.lines[0].hanzi)
  await user.click(button('Đoạn sau'))
  expect(play.mock.lastCall?.[0].hanzi).toBe(first.hanzi)
})

test('nghe liên tục: chưa xong tập nào, hoặc chỉ nghe câu hay quên, thì không có mục hội thoại', () => {
  openApp('/nghe-lien-tuc', { ...afterEpisodes(1), lessons: [] })
  expect(screen.queryByRole('radio', { name: 'Hội thoại' })).toBeNull()
  expect(screen.getByRole('radio', { name: 'Nghe hiểu' })).toBeTruthy()
})

test('sổ câu: gõ một chữ khớp quá nhiều câu thì chỉ hiện 30 câu và nhắc gõ thêm', async () => {
  const { user } = openApp('/so-cau')
  await user.type(screen.getByRole('searchbox'), 't')
  expect(document.querySelectorAll('main li')).toHaveLength(30)
  expect(has(/Còn \d+ câu nữa/)).toBe(true)
  await user.type(screen.getByRole('searchbox'), 'iền mặt')
  expect(has(/câu nữa/)).toBe(false)
})

test('đóng vai lại tập cũ: xong thì về trang chủ, không mời xem tập đã xem', async () => {
  const replay = async (doneCount: number) => {
    const { user } = openApp('/bai/chao-hoi/hoi-thoai', afterEpisodes(doneCount))
    await user.click(button(/^Tự nói/))
    for (const _ of lessons[0].dialogue.lines) await user.click(button(/^(Tiếp|Tôi nói rồi)$/))
  }
  await replay(1)
  expect(has('Tập sau')).toBe(true)
  expect(screen.getByRole('link', { name: /^Xem tập 2/ })).toBeTruthy()
  cleanup()
  await replay(2)
  expect(has('Hết tập 1')).toBe(true)
  expect(has('Tập sau')).toBe(false)
  expect(screen.queryByRole('link', { name: /^Xem tập/ })).toBeNull()
})

test('nói số: nhìn số tự nói, xem câu mẫu mới nghe đọc, câu chưa trơn gặp lại một lần', async () => {
  const { user, play } = openApp('/nghe-so')
  await user.click(await screen.findByRole('radio', { name: 'Nói' }))
  await user.click(screen.getByRole('button', { name: /^Nói giá tiền/ }))
  const reveal = () => user.click(screen.getByRole('button', { name: 'Xem câu mẫu' }))
  expect(screen.getByText(/ tệ$/)).toBeTruthy()
  expect(play).not.toHaveBeenCalled()
  await reveal()
  expect(play).toHaveBeenCalledTimes(1)
  await user.click(screen.getByRole('button', { name: 'Chưa trơn' }))
  for (let index = 1; index <= 10; index++) {
    await reveal()
    await user.click(screen.getByRole('button', { name: 'Nói được' }))
  }
  expect(await screen.findByText('Nói được 9/10')).toBeTruthy()
  expect(has('Nói lại 1 câu')).toBe(true)
  await user.click(screen.getByRole('button', { name: 'Chọn kiểu khác' }))
  expect(screen.getByRole('radio', { name: 'Nói' })).toHaveProperty('checked', true)
})

test('nói thứ, ngày: chỉ nhắc "tháng trước, ngày sau" khi đề là ngày tháng', async () => {
  const { user } = openApp('/nghe-so')
  await user.click(await screen.findByRole('radio', { name: 'Nói' }))
  await user.click(screen.getByRole('button', { name: /^Nói thứ, ngày/ }))
  for (let index = 0; index < 10; index++) {
    const isDate = screen.queryByText(/tháng \d/) !== null
    expect(screen.queryByText(/Tháng trước, ngày sau/) !== null).toBe(isDate)
    await user.click(screen.getByRole('button', { name: 'Xem câu mẫu' }))
    await user.click(screen.getByRole('button', { name: 'Nói được' }))
  }
  expect(await screen.findByText('Nói được 10/10')).toBeTruthy()
  expect(has(/^Nói lại/)).toBe(false)
})

test('nghe liên tục: nghe lại được câu vừa lỡ; 30 phút không chạm máy thì tự dừng', async () => {
  vi.useFakeTimers({ shouldAdvanceTime: true })
  const { play, keepOn } = openApp('/nghe-lien-tuc', afterEpisodes(1))
  const release = vi.fn()
  keepOn.mockReturnValue(release)
  const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
  await user.click(button('Phát'))
  await act(() => vi.advanceTimersByTimeAsync(1_000))
  await user.click(button('Nghe lại câu này'))
  expect(play).toHaveBeenCalledTimes(2)
  expect(play.mock.calls[1][0]).toBe(play.mock.calls[0][0])

  await act(() => vi.advanceTimersByTimeAsync(29 * 60_000))
  expect(has('Đã tự dừng')).toBe(false)
  await act(() => vi.advanceTimersByTimeAsync(2 * 60_000))
  expect(has('Đã tự dừng')).toBe(true)
  // Dừng thì cũng thôi giữ màn sáng.
  expect(release).toHaveBeenCalled()
  const heard = play.mock.calls.length
  await act(() => vi.advanceTimersByTimeAsync(60_000))
  expect(play).toHaveBeenCalledTimes(heard)
  await user.click(button('Phát'))
  expect(has('Đã tự dừng')).toBe(false)
})

test('nhật ký của Minh: nghe từ lạ trước, bấm mới đọc cả đoạn, cuối cùng ghi là Minh đã kể', async () => {
  const diary = messages.find(({ kind, lesson }) => kind === 'nhat-ky' && lesson === lessons[2].id)!
  const { user, play } = openApp('/nghe-len', afterEpisodes(3))
  await user.click(button(new RegExp(diary.title)))
  const [word] = diary.words!
  expect(play).not.toHaveBeenCalled()
  await user.click(button(new RegExp(word.pinyin)))
  expect(play.mock.calls.map(([clip]) => clip.hanzi)).toEqual([word.hanzi])
  await user.click(button('Nghe cả đoạn'))
  expect(play.mock.calls.map(([clip]) => clip.hanzi)).toContain(diary.lines[0].hanzi)
  await user.click(button('Trả lời câu hỏi'))
  for (const { answer } of diary.questions) {
    await user.click(button(answer))
    await user.click(button(/^(Tiếp|Xem lời thoại)$/))
  }
  expect(screen.getByText('Minh đã kể')).toBeTruthy()

  await user.click(button('Kể lại, chỉ nhìn ý'))
  expect(has(diary.lines[1].meaning)).toBe(true)
  expect(has(diary.lines[1].pinyin)).toBe(false)
  await user.click(button('Nói xong, xem câu mẫu'))
  expect(has(diary.lines[1].pinyin)).toBe(true)
  await user.click(button('Xong'))
  expect(screen.getByText('Minh đã kể')).toBeTruthy()
})

test('nghe kỹ từng từ: chọn sai thì nghe lại được từ đã chọn, chơi hết có kết quả', async () => {
  const { user, play, store } = openApp('/nghe-ky', afterEpisodes(4))
  await user.click(button('Bắt đầu'))
  for (let index = 0; index < CLOSE_ROUND; index++) {
    const heard = play.mock.lastCall![0].hanzi
    expect(has(heard)).toBe(false)
    const choices = [...document.querySelectorAll<HTMLButtonElement>('[data-choice]')]
    expect(choices).toHaveLength(3)
    const isTarget = (choice: HTMLButtonElement) => heard.includes(choice.dataset.word ?? choice.querySelector('[data-word]')?.getAttribute('data-word') ?? '?')
    const pick = choices.find((choice) => (index === 0 ? !isTarget(choice) : isTarget(choice)))
    await user.click(pick!)
    expect(has(heard)).toBe(true)
    expect(has('Câu bạn chọn nghe thế này:')).toBe(index === 0)
    await user.click(button(index === CLOSE_ROUND - 1 ? 'Xem kết quả' : 'Tiếp'))
  }
  expect(has(`Đúng ${CLOSE_ROUND - 1}/${CLOSE_ROUND}`)).toBe(true)
  expect(has('Nghe lại 1 câu')).toBe(true)
  expect(store.saveSettings).toHaveBeenCalledWith(expect.objectContaining({ today: expect.objectContaining({ done: ['choi'] }) }))
})

test('nghe kỹ từng từ: người mới được dẫn về học trước', () => {
  openApp('/nghe-ky')
  expect(has(/^Học xong tập \d+ là chơi được\.$/)).toBe(true)
  expect(screen.getByRole('link', { name: 'Vào học' })).toBeTruthy()
})
