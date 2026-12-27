import { splitPinyin } from '../content/pinyin'
import type { DrillSound, IntroCard, Lesson, Phrase, StoryLeg, ToneSet } from '../content/schema'
import { pickDistractors } from './distractors'
import { shuffle, type Random } from './quiz'

/** Một bước nhỏ trong chặng. */
export type Step =
  | { kind: 'mo-dau' }
  | { kind: 'meo'; card: IntroCard }
  /** Câu mới: đoán nghĩa trước, giải thích sau. */
  | { kind: 'doan'; phrase: Phrase; options: readonly Phrase[] }
  | { kind: 'nghe'; phrase: Phrase; options: readonly Phrase[]; isWarmUp: boolean }
  | { kind: 'xep'; phrase: Phrase; answer: readonly string[]; tiles: readonly string[] }
  | { kind: 'thanh'; target: DrillSound; options: readonly DrillSound[] }
  | { kind: 'ghep'; phrases: readonly Phrase[] }
  /** theo: nhìn pinyin nói theo. nho: chỉ thấy tiếng Việt, tự nhớ rồi nói. */
  | { kind: 'noi'; phrase: Phrase; mode: 'theo' | 'nho' }

type LegInput = {
  lesson: Lesson
  leg: StoryLeg
  /** Các câu đã học ở những chặng trước, mới nhất ở cuối. */
  known: readonly Phrase[]
  toneSets: readonly ToneSet[]
  random?: Random
}

const GUESS_OPTIONS = 3
const LISTEN_OPTIONS = 4
const MIN_TILES = 3
const MAX_ORDER_STEPS = 2
const MATCH_PAIRS = 4
const WARM_UPS = 2
/** Khởi động bằng các câu học gần đây nhất. */
const RECENT_COUNT = 10
const TONE_QUESTIONS = 2
const RECALL_COUNT = 2
const TONE_CARD = /^Thanh ([1-4]):/

/** Các từ pinyin viết thường, bỏ dấu câu, để xếp lại thành câu. */
export function wordTiles(pinyin: string): string[] {
  return (splitPinyin(pinyin) ?? [])
    .reduce<string[]>(
      (words, { text, startsWord }) => (startsWord ? [...words, text] : [...words.slice(0, -1), `${words.at(-1) ?? ''}${text}`]),
      [],
    )
    .map((word) => word.toLowerCase())
}

function pickOptions(target: Phrase, pool: readonly Phrase[], count: number, random: Random): Phrase[] {
  const others = pool.filter(
    (item, index) =>
      item.meaning !== target.meaning && pool.findIndex((other) => other.meaning === item.meaning) === index,
  )
  return shuffle([target, ...shuffle(others, random).slice(0, count - 1)], random)
}

/** Xáo cho tới khi khác thứ tự đúng. */
function shuffleTiles(words: readonly string[], random: Random): string[] {
  const mixed = shuffle(words, random)
  return mixed.join(' ') === words.join(' ') ? [...words.slice(1), words[0]] : mixed
}

function orderStep(phrase: Phrase, random: Random): Step[] {
  const answer = wordTiles(phrase.pinyin)
  return answer.length < MIN_TILES ? [] : [{ kind: 'xep', phrase, answer, tiles: shuffleTiles(answer, random) }]
}

/** Chỉ hỏi những thanh người học đã được giới thiệu. */
function toneSteps({ lesson, leg, toneSets }: LegInput, random: Random): Step[] {
  if (!lesson.hasToneDrill) return []
  const teaches = lesson.intro.some((card) => TONE_CARD.test(card.title))
  const introduced = lesson.intro
    .slice(0, Math.max(-1, ...leg.tips) + 1)
    .filter((card) => TONE_CARD.test(card.title)).length
  const toneCount = teaches ? introduced : 4
  if (toneCount < 2) return []
  return shuffle(toneSets, random)
    .slice(0, TONE_QUESTIONS)
    .map((set) => {
      const options = set.sounds.slice(0, toneCount)
      return { kind: 'thanh', target: shuffle(options, random)[0], options }
    })
}

export function legPhrases(lesson: Lesson, leg: StoryLeg): Phrase[] {
  return leg.phrases.flatMap((id) => lesson.phrases.find((phrase) => phrase.id === id) ?? [])
}

/**
 * Xen kẽ đoán, nói, nghe: câu vừa học được hỏi lại ngay sau câu kế tiếp.
 * Cuối chặng trộn các câu lại: xếp từ, nối cặp, tự nhớ rồi nói.
 */
export function buildLeg(input: LegInput): Step[] {
  const { lesson, leg, known, random = Math.random } = input
  const phrases = legPhrases(lesson, leg)
  const outside = lesson.phrases.filter((phrase) => !leg.phrases.includes(phrase.id))
  const pool = [...phrases, ...known.slice(-RECENT_COUNT), ...outside]
  const listen = (phrase: Phrase, isWarmUp = false): Step => ({
    kind: 'nghe',
    phrase,
    options: shuffle([phrase, ...pickDistractors(phrase, isWarmUp ? [...known, ...outside] : pool, LISTEN_OPTIONS - 1, random)], random),
    isWarmUp,
  })
  const tips = leg.tips.map((index): Step => ({ kind: 'meo', card: lesson.intro[index] }))

  const learn = phrases.flatMap((phrase, index): Step[] => [
    ...(index === 0 ? [] : tips.slice(index - 1, index === phrases.length - 1 ? undefined : index)),
    // Đáp án nhiễu lấy ngoài chặng, để lần đoán đầu tiên không phải chọn giữa hai câu gần giống nhau.
    { kind: 'doan', phrase, options: pickOptions(phrase, outside, GUESS_OPTIONS, random) },
    { kind: 'noi', phrase, mode: 'theo' },
    ...(index === 0 ? [] : [listen(phrases[index - 1])]),
  ])
  const warmUps = shuffle(known.slice(-RECENT_COUNT), random).slice(0, WARM_UPS).map((phrase) => listen(phrase, true))
  const matchFillers = shuffle(known.slice(-RECENT_COUNT), random).slice(0, MATCH_PAIRS - phrases.length)

  return [
    { kind: 'mo-dau' },
    ...warmUps,
    ...learn,
    ...toneSteps(input, random),
    listen(phrases[phrases.length - 1]),
    ...shuffle(phrases, random).flatMap((phrase) => orderStep(phrase, random)).slice(0, MAX_ORDER_STEPS),
    { kind: 'ghep', phrases: [...phrases, ...matchFillers] },
    ...shuffle(phrases, random).slice(0, RECALL_COUNT).map((phrase): Step => ({ kind: 'noi', phrase, mode: 'nho' })),
  ]
}

/** Trả lời sai thì gặp lại bước đó ở cuối chặng, với thứ tự đáp án mới. */
export function retryStep(step: Step, random: Random = Math.random): Step | null {
  if (step.kind === 'nghe') return { ...step, options: shuffle(step.options, random) }
  if (step.kind === 'thanh') return step
  if (step.kind === 'xep') return { ...step, tiles: shuffleTiles(step.answer, random) }
  return null
}
