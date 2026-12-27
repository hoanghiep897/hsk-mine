// @vitest-environment jsdom
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { findLesson, lessons, patterns, stages, toneSets } from '../core/content/loadContent'
import { toneOf } from '../core/content/pinyin'
import { twoSyllableWords } from '../core/practice/wordTones'
import { DEFAULT_SETTINGS, serializeBackup, type Snapshot } from '../core/progress/backup'
import { dayKey } from '../core/progress/studyDay'
import { createCards } from '../core/srs/scheduler'
import type { AudioProvider } from '../platform/audio/types'
import type { ProgressStore } from '../platform/storage/progressStore'
import { App } from './App'
import { LearnerProvider } from './learner'
import { ServicesContext, type Services } from './services'

const EMPTY: Snapshot = { cards: [], lessons: [], days: [], settings: DEFAULT_SETTINGS }
const lesson = findLesson('chao-hoi')!

beforeEach(() => {
  localStorage.clear()
  vi.stubGlobal('scrollTo', () => undefined)
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener: () => undefined, removeEventListener: () => undefined }))
  Element.prototype.scrollIntoView = () => undefined
  URL.createObjectURL = () => 'blob:x'
  URL.revokeObjectURL = () => undefined
})
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

function createStore() {
  const ok = () => vi.fn().mockResolvedValue(undefined)
  return {
    load: vi.fn(), saveCard: ok(), addCards: ok(), saveLesson: ok(), addDay: ok(), saveSettings: ok(), replaceAll: ok(),
  } satisfies Record<keyof ProgressStore, unknown>
}

function open(path: string, { services = {}, initial = EMPTY }: { services?: Partial<Services>; initial?: Snapshot } = {}) {
  location.hash = `#${path}`
  const play = vi.fn<AudioProvider['play']>().mockResolvedValue({ status: 'ended' })
  const playUrl = vi.fn<AudioProvider['playUrl']>().mockResolvedValue({ status: 'ended' })
  const store = createStore()
  const all: Services = {
    audio: { play, playMeaning: vi.fn<AudioProvider['playMeaning']>().mockResolvedValue({ status: 'ended' }), playUrl, stop: vi.fn() },
    speech: { voiceStatus: () => Promise.resolve({ status: 'ready', name: 'Tingting' }), hasVietnamese: () => false },
    recorder: { unavailableReason: () => null, start: () => Promise.resolve({ ok: false, reason: 'denied' }) },
    voice: { decode: () => Promise.resolve(null) },
    diary: { list: () => Promise.resolve([]), keep: () => Promise.resolve(null), clear: () => Promise.resolve(true) },
    recognizer: { isSupported: () => false, listen: vi.fn() },
    effects: { play: vi.fn() },
    haptics: { isSupported: () => false, play: vi.fn() },
    screen: { keepOn: () => () => undefined },
    device: 'android',
    install: { way: () => 'khac', subscribe: () => () => undefined, install: () => Promise.resolve() },
    files: { save: () => Promise.resolve(true) },
    clock: { read: () => ({}) },
    ...services,
  }
  render(
    <ServicesContext value={all}>
      <LearnerProvider initial={initial} store={store}>
        <App />
      </LearnerProvider>
    </ServicesContext>,
  )
  return { user: userEvent.setup(), play, playUrl, store }
}

const button = (name: string | RegExp) => screen.getByRole('button', { name })

test('học hết câu mới thì tạo 20 thẻ và lưu tiến độ', async () => {
  const { user, store } = open('/bai/chao-hoi/hoc')
  for (let step = 0; step < lesson.intro.length + lesson.phrases.length - 1; step++) await user.click(button('Tiếp'))
  await user.click(button('Học xong'))
  expect(screen.getByText('Xong 10 câu')).toBeTruthy()
  expect(store.addCards.mock.calls[0][0]).toHaveLength(20)
  expect(store.saveLesson).toHaveBeenCalledWith({ lessonId: 'chao-hoi', done: ['hoc'] })
})

test('luyện nghe không để lộ chữ trước khi trả lời', async () => {
  const { user, play } = open('/bai/chao-hoi/nghe')
  const played = play.mock.calls[0][0].hanzi
  const target = lesson.phrases.find((phrase) => phrase.hanzi === played)!
  expect(screen.queryByText(played)).toBeNull()
  expect(document.querySelector('[lang="zh-Latn-pinyin"]')).toBeNull()
  await user.click(button(target.meaning))
  expect(screen.getByText(played)).toBeTruthy()
  expect(screen.getByText('Đúng')).toBeTruthy()
})

test('không có giọng zh-CN thì hướng dẫn cài', async () => {
  const failed = { status: 'failed', reason: 'no-voice' } as const
  const audio: AudioProvider = { play: () => Promise.resolve(failed), playMeaning: () => Promise.resolve({ status: 'ended' }), playUrl: () => Promise.resolve(failed), stop: () => undefined }
  open('/bai/chao-hoi/nghe', { services: { audio } })
  expect(await screen.findByText('Máy chưa có giọng tiếng Trung')).toBeTruthy()
})

test('từ chối micro thì báo rõ và vẫn học tiếp được', async () => {
  const { user } = open('/bai/chao-hoi/noi')
  await user.click(button('Bấm để ghi âm'))
  expect(await screen.findByText('App chưa được dùng micro')).toBeTruthy()
  await user.click(button('Câu tiếp'))
  expect(screen.getByText('2/10')).toBeTruthy()
})

test('luyện nói: nói theo hết bài rồi nói lại từ trí nhớ, chỉ thấy nghĩa', async () => {
  const { user, play } = open('/bai/chao-hoi/noi')
  const [first, second] = lesson.phrases
  expect(screen.getByText(first.hanzi)).toBeTruthy()
  for (const _ of lesson.phrases.slice(1)) await user.click(button('Câu tiếp'))
  await user.click(button('Nói xong'))
  await user.click(button('Nói từ trí nhớ'))
  expect(screen.getByText(first.meaning)).toBeTruthy()
  expect(screen.queryByText(first.hanzi)).toBeNull()
  await user.click(button('Xem câu mẫu'))
  expect(screen.getByText(first.hanzi)).toBeTruthy()
  expect(play.mock.lastCall?.[0]).toEqual(first)
  await user.click(button('Câu tiếp'))
  expect(screen.getByText(second.meaning)).toBeTruthy()
  expect(screen.queryByText(second.hanzi)).toBeNull()
})

test('ghi âm rồi phát mẫu trước, giọng mình sau', async () => {
  const recorder: Services['recorder'] = {
    unavailableReason: () => null,
    start: () => Promise.resolve({ ok: true, recording: { canAutoStop: false, stop: () => undefined, result: Promise.resolve(new Blob(['x'])) } }),
  }
  const { user, play, playUrl } = open('/bai/chao-hoi/noi', { services: { recorder } })
  await user.click(button('Bấm để ghi âm'))
  await user.click(await screen.findByRole('button', { name: 'Mẫu rồi tôi' }))
  await waitFor(() => expect(playUrl).toHaveBeenCalledWith('blob:x'))
  expect(play.mock.invocationCallOrder[0]).toBeLessThan(playUrl.mock.invocationCallOrder[0])
})

test('chạm đúp nút ghi âm thì chỉ cách ghi, không đưa bản ghi rỗng ra nghe', async () => {
  const recorder: Services['recorder'] = {
    unavailableReason: () => null,
    start: () => Promise.resolve({ ok: true, recording: { canAutoStop: false, stop: () => undefined, result: Promise.resolve(new Blob([])) } }),
  }
  const { user } = open('/bai/chao-hoi/noi', { services: { recorder } })
  await user.click(button('Bấm để ghi âm'))
  expect(await screen.findByText('Ghi ngắn quá')).toBeTruthy()
  expect(screen.queryByRole('button', { name: 'Giọng tôi' })).toBeNull()
  expect(button('Bấm để ghi âm')).toBeTruthy()
})

test('kết quả nhận giọng nói ghi rõ không phải điểm phát âm', async () => {
  const recognizer: Services['recognizer'] = {
    isSupported: () => true,
    listen: () => ({ stop: () => undefined, result: Promise.resolve({ ok: true, alternatives: ['你好'] }) }),
  }
  const { user } = open('/bai/chao-hoi/noi', { services: { recognizer } })
  await user.click(button('Thử xem máy có nghe ra không'))
  expect(await screen.findByText('Máy nghe ra đúng câu')).toBeTruthy()
  expect(screen.getByText(/không phải điểm phát âm/)).toBeTruthy()
})

test('ôn tập: trả lời Quên thì thẻ quay lại trong cùng lượt', async () => {
  const cards = createCards([lesson.phrases[0].id], new Date(Date.now() - 1000)).slice(0, 1)
  const { user, store } = open('/on-tap', { initial: { ...EMPTY, cards } })
  await user.click(button('Xem đáp án'))
  await user.click(button(/^Quên/))
  await user.click(button('Xem đáp án'))
  await user.click(button(/^Dễ/))
  expect(screen.getByText('Xong lượt này: 2 câu trả lời')).toBeTruthy()
  expect(screen.getByText('Vừa quên 1 câu')).toBeTruthy()
  expect(store.saveCard).toHaveBeenCalledTimes(2)
})

test('ôn tập: câu từng quên thì hiện lại mẹo, câu chưa quên thì không', async () => {
  const phrase = lesson.phrases.find(({ note }) => note)!
  const cards = createCards([phrase.id], new Date(Date.now() - 1000)).slice(0, 1)
  const { user } = open('/on-tap', { initial: { ...EMPTY, cards } })
  await user.click(button('Xem đáp án'))
  expect(screen.queryByText(phrase.note!)).toBeNull()
  await user.click(button(/^Quên/))
  await user.click(button('Xem đáp án'))
  expect(screen.getByText(phrase.note!)).toBeTruthy()
})

test('ôn tập: bấm nhầm thì sửa lại được, lịch ôn trở về như cũ', async () => {
  const cards = createCards([lesson.phrases[0].id], new Date(Date.now() - 1000))
  const { user, store } = open('/on-tap', { initial: { ...EMPTY, cards } })
  await user.click(button('Xem đáp án'))
  await user.click(button(/^Quên/))
  await user.click(button(/Sửa lại/))
  const restored = store.saveCard.mock.lastCall?.[0]
  expect(cards).toContainEqual(restored)
  // Thẻ cũ hiện lại kèm đáp án, và lượt Quên không còn được tính.
  for (let index = 0; index < cards.length; index++) {
    if (index > 0) await user.click(button('Xem đáp án'))
    await user.click(button(/^Dễ/))
  }
  expect(screen.getByText(`Xong lượt này: ${cards.length} câu trả lời`)).toBeTruthy()
  expect(screen.queryByText(/Vừa quên/)).toBeNull()
})

test('ôn tập: bấm nhầm ở thẻ cuối vẫn sửa lại được', async () => {
  const cards = createCards([lesson.phrases[0].id], new Date(Date.now() - 1000)).slice(0, 1)
  const { user, store } = open('/on-tap', { initial: { ...EMPTY, cards } })
  await user.click(button('Xem đáp án'))
  await user.click(button(/^Dễ/))
  await user.click(button(/Vừa bấm “Dễ”. Sửa lại/))
  expect(store.saveCard.mock.lastCall?.[0]).toEqual(cards[0])
  await user.click(button(/^Nhớ/))
  await user.click(button('Xem đáp án'))
  await user.click(button(/^Dễ/))
  expect(screen.getByText('Xong lượt này: 2 câu trả lời')).toBeTruthy()
})

test('phím tắt: Enter đi tiếp, số để chọn, N để nghe', async () => {
  const cards = createCards([lesson.phrases[0].id], new Date(Date.now() - 1000)).slice(0, 1)
  const { user, play } = open('/on-tap', { initial: { ...EMPTY, cards } })
  await user.keyboard('{Enter}')
  expect(button(/^Quên/)).toBeTruthy()
  const before = play.mock.calls.length
  await user.keyboard('n')
  expect(play.mock.calls.length).toBe(before + 1)
  await user.keyboard('4')
  expect(screen.getByText('Xong lượt này: 1 câu trả lời')).toBeTruthy()
})

test('đóng vai: chọn sai được báo nghĩa, chọn đúng rồi mới đi tiếp', async () => {
  const { user, play } = open('/bai/chao-hoi/hoi-thoai')
  const { lines } = lesson.dialogue
  await user.click(button(/có gợi ý/))
  await waitFor(() => expect(play).toHaveBeenCalledWith(lines[0], 'normal', 1))
  await user.click(button('Tiếp'))
  expect(screen.getByText('Chọn câu trả lời')).toBeTruthy()
  expect(screen.queryByRole('button', { name: 'Tôi nói rồi' })).toBeNull()
  const wrong = screen.getAllByRole('button').find((item) => item.className.includes('min-h-16') && item.textContent !== lines[1].pinyin)!
  await user.click(wrong)
  expect(screen.getByText(/Câu vừa chọn nghĩa là/)).toBeTruthy()
  await user.click(button(lines[1].pinyin))
  expect(button('Tôi nói rồi')).toHaveProperty('disabled', false)
})

test('đóng vai cách khó: chỉ hiện nghĩa cho tới khi xem câu mẫu', async () => {
  const { user } = open('/bai/chao-hoi/hoi-thoai')
  await user.click(button(/Khó hơn/))
  await user.click(button('Tiếp'))
  expect(screen.queryByText(lesson.dialogue.lines[1].hanzi)).toBeNull()
  await user.click(button('Xem câu mẫu'))
  expect(screen.getByText(lesson.dialogue.lines[1].hanzi)).toBeTruthy()
})

const backupOf = (data: Snapshot) => new File([serializeBackup(data, new Date())], 'x.json', { type: 'application/json' })

test('máy đang có tiến độ: nhập sao lưu phải xác nhận rồi mới thay', async () => {
  const data: Snapshot = { ...EMPTY, days: ['2026-01-01'] }
  const { user, store } = open('/cai-dat', { initial: { ...EMPTY, days: ['2026-01-05'] } })
  await user.upload(screen.getByLabelText('Nhập file sao lưu'), backupOf(data))
  expect(await screen.findByText('Thay toàn bộ tiến độ hiện tại?')).toBeTruthy()
  expect(store.replaceAll).not.toHaveBeenCalled()
  await user.click(button('Thay'))
  expect(await screen.findByText('Đã nhập xong: 0 thẻ, 1 ngày học.')).toBeTruthy()
  expect(store.replaceAll).toHaveBeenCalledWith(data)
})

test('máy mới còn trống: từ trang chủ tới chỗ nhập, chọn file là xong', async () => {
  const data: Snapshot = { ...EMPTY, days: ['2026-01-01'] }
  const { user, store } = open('/')
  await user.click(await screen.findByRole('link', { name: 'Đã học trên máy khác? Nhập tiến độ' }))
  await user.upload(await screen.findByLabelText('Nhập file sao lưu'), backupOf(data))
  expect(await screen.findByText('Đã nhập xong: 0 thẻ, 1 ngày học.')).toBeTruthy()
  expect(store.replaceAll).toHaveBeenCalledWith(data)
  await user.click(screen.getByRole('link', { name: 'Học tiếp' }))
  expect(screen.queryByText(/Đã học trên máy khác/)).toBeNull()
})

test('mọi bài trong lộ trình đều đã có nội dung, theo đúng thứ tự', () => {
  const planned = stages.flatMap((stage) => stage.lessons.map((item) => item.id))
  expect(lessons.map((item) => item.id)).toEqual(planned)
})

test.each(lessons.map((item) => [item.title, item] as const))('bài "%s": học và hội thoại đi được từ đầu đến cuối', async (_title, item) => {
  const study = open(`/bai/${item.id}/hoc`)
  for (let step = 1; step < item.intro.length + item.phrases.length; step++) await study.user.click(button('Tiếp'))
  await study.user.click(button('Học xong'))
  expect(study.store.addCards.mock.calls[0][0]).toHaveLength(item.phrases.length * 2)
  cleanup()

  const talk = open(`/bai/${item.id}/hoi-thoai`)
  await talk.user.click(button(/có gợi ý/))
  for (const line of item.dialogue.lines) {
    const isMine = line.role === item.dialogue.learnerRole
    if (isMine) await talk.user.click(button(line.pinyin))
    await talk.user.click(button(isMine ? 'Tôi nói rồi' : 'Tiếp'))
  }
  expect(talk.store.saveLesson).toHaveBeenCalledWith({ lessonId: item.id, done: ['hoi-thoai'] })
})

test('trang chủ hiện bài hôm nay, thẻ cần ôn, chuỗi ngày và dẫn tới phần kế tiếp', async () => {
  const cards = createCards([lesson.phrases[0].id], new Date(Date.now() - 1000))
  const initial: Snapshot = { ...EMPTY, cards, days: [dayKey(new Date())], lessons: [{ lessonId: 'chao-hoi', done: ['chang-1'] }] }
  const { user } = open('/', { initial })
  expect(screen.getByRole('link', { name: 'Ôn 2 thẻ' })).toBeTruthy()
  expect(screen.getByText('1 ngày liền')).toBeTruthy()
  await user.click(screen.getByRole('link', { name: /Học tiếp.*Hỏi thăm/ }))
  expect(screen.getByText(/hỏi thăm vài câu/)).toBeTruthy()
})

test('trang tập có 4 chặng, đánh dấu chặng đã xong, và có 4 phần luyện thêm', () => {
  open('/bai/chao-hoi', { initial: { ...EMPTY, lessons: [{ lessonId: 'chao-hoi', done: ['chang-1'] }] } })
  expect(screen.getAllByRole('listitem').filter((item) => item.querySelector('a[href*="/bai/chao-hoi/"]'))).toHaveLength(8)
  expect(screen.getAllByText('Học lại')).toHaveLength(1)
})

test('luyện thanh trong bài: đủ 10 câu thì ghi nhận phần đã xong', async () => {
  const { user, play, store } = open('/bai/chao-hoi/thanh')
  for (let question = 0; question < 10; question++) {
    const sound = play.mock.calls.at(-1)![0]
    const tone = toneOf(toneSets.flatMap((set) => set.sounds).find((item) => item.hanzi === sound.hanzi)!.pinyin)
    await user.click(button(`Thanh ${tone}`))
    await user.click(button('Tiếp'))
  }
  expect(screen.getByText('Đúng 10/10')).toBeTruthy()
  expect(store.saveLesson).toHaveBeenCalledWith({ lessonId: 'chao-hoi', done: ['thanh'] })
})

test('luyện cặp âm dễ nhầm: có mẹo và nghe so sánh sau khi trả lời', async () => {
  const { user, play } = open('/luyen-thanh')
  await user.click(button(/^z \/ zh/))
  expect(screen.queryByText(/đầu lưỡi thẳng/)).toBeNull()
  await user.click(document.querySelector<HTMLElement>('main .mt-auto button')!)
  expect(screen.getByText(/đầu lưỡi thẳng/)).toBeTruthy()
  const before = play.mock.calls.length
  await user.click(screen.getAllByRole('button', { name: /^zh?[ǎì]o?$/ }).at(-1)!)
  expect(play.mock.calls.length).toBe(before + 1)
})

test('nghe nhầm thanh thì chỉ ngay cách phân biệt hai thanh đó', async () => {
  const { user, play } = open('/luyen-thanh')
  await user.click(button(/^Bốn thanh/))
  const { hanzi } = play.mock.lastCall![0]
  const spoken = toneSets.flatMap((set) => set.sounds).find((item) => item.hanzi === hanzi)!.pinyin
  const wrongTone = toneOf(spoken) === 1 ? 4 : 1
  await user.click(button(`Thanh ${wrongTone}`))
  expect(screen.getByText(/Bấm để nghe so sánh/).textContent).toMatch(/^Thanh 1|^Cả hai đều bắt đầu cao/)
})

test('nghe nhầm thanh thì cuối lượt có âm đó để nghe lại, và luyện lại được ngay', async () => {
  const { user, play } = open('/luyen-thanh')
  await user.click(button(/^Bốn thanh/))
  const target = play.mock.calls.at(-1)![0]
  const pinyin = toneSets.flatMap((set) => set.sounds).find((item) => item.hanzi === target.hanzi)!.pinyin
  for (let question = 0; question < 10; question++) {
    const sound = play.mock.calls.at(-1)![0]
    const tone = toneOf(toneSets.flatMap((set) => set.sounds).find((item) => item.hanzi === sound.hanzi)!.pinyin)
    await user.click(button(`Thanh ${question === 0 ? (tone % 4) + 1 : tone}`))
    await user.click(button('Tiếp'))
  }
  expect(screen.getByText(/đúng 9\/10/)).toBeTruthy()
  await user.click(button(pinyin))
  expect(play.mock.calls.at(-1)![0].hanzi).toBe(target.hanzi)
  await user.click(button('Luyện lại'))
  expect(button('Nghe rồi chọn đáp án')).toBeTruthy()
})

test('tắt chữ Hán thì bài học không hiện chữ Hán', async () => {
  const { user } = open('/bai/chao-hoi/noi', { initial: { ...EMPTY, settings: { ...DEFAULT_SETTINGS, showHanzi: false } } })
  expect(screen.queryByText(lesson.phrases[0].hanzi)).toBeNull()
  await user.click(button('Nghe chậm'))
})

test('bài không tồn tại thì báo rõ', () => {
  open('/bai/khong-co')
  expect(screen.getByText('Không tìm thấy bài này')).toBeTruthy()
})

test('luyện thanh trong từ hai âm: chọn sai thì chỉ cách phân biệt, cuối lượt nghe lại được từ đã nhầm', async () => {
  const { user, play } = open('/luyen-thanh')
  await user.click(button(/^Thanh trong từ hai âm/))
  const words = twoSyllableWords(patterns)
  const heard = () => words.find(({ hanzi }) => hanzi === play.mock.lastCall![0].hanzi)!
  const missed = heard()
  for (let question = 0; question < 10; question++) {
    const right = heard().tones.join(' – ')
    const options = screen.getAllByRole('button', { name: /^Thanh \d, thanh \d$/ })
    expect(options).toHaveLength(4)
    await user.click(options.find((option) => (option.textContent === right) === (question > 0))!)
    if (question === 0) expect(screen.getAllByText(/^(Thanh \d .*\.|Cả hai đều .*)$/).length).toBeGreaterThan(0)
    await user.click(button('Tiếp'))
  }
  expect(screen.getByText(/đúng 9\/10/)).toBeTruthy()
  await user.click(button(missed.pinyin))
  expect(play.mock.lastCall![0].hanzi).toBe(missed.hanzi)
})
