import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { pinyin } from 'pinyin-pro'
import type { ZodType } from 'zod'
import { rulesIn } from '../src/core/content/letters'
import { hanziOnly, splitPinyin, stripTone, toneOf } from '../src/core/content/pinyin'
import {
  lessonSchema,
  lettersSchema,
  callsSchema,
  missionsSchema,
  overheardSchema,
  pairDrillSchema,
  aboutSchema,
  patternsSchema,
  repliesSchema,
  situationsSchema,
  stagesSchema,
  storySchema,
  toneDrillSchema,
  type AudioRef,
  type Lesson,
} from '../src/core/content/schema'
import { validateCalls, validateMissions } from '../src/core/content/validateMissions'
import { NO_WORD } from '../src/core/practice/aboutMe'
import { buildSentence, NO_AUDIO } from '../src/core/practice/patterns'
import { findDuplicates, validateEpisode, validateLesson, validateReplies, validateSituations, validateSpoken, type Issue } from '../src/core/content/validate'

const ROOT = resolve(import.meta.dirname, '..')
const LESSON_DIR = join(ROOT, 'content/lessons')

type Checkable = { where: string; hanzi: string; pinyin: string; audio: AudioRef }

const issueList: Issue[] = []
const report = (issues: readonly Issue[]) => issueList.push(...issues)

function load<T>(path: string, schema: ZodType<T>): T | null {
  try {
    const result = schema.safeParse(JSON.parse(readFileSync(join(ROOT, path), 'utf8')))
    if (result.success) return result.data
    report(
      result.error.issues.map((issue) => ({
        level: 'error',
        where: `${path} › ${issue.path.join('.')}`,
        message: issue.message,
      })),
    )
  } catch (cause) {
    report([{ level: 'error', where: path, message: cause instanceof Error ? cause.message : String(cause) }])
  }
  return null
}

function checkAudio({ where, audio }: Checkable): Issue[] {
  return [audio.normal, audio.slow]
    .filter((path): path is string => path !== null && !existsSync(join(ROOT, 'public', path)))
    .map((path) => ({ level: 'error', where, message: `thiếu file public/${path}` }))
}

/** Chữ nhiều âm mà pinyin-pro đọc sai hoặc đọc kiểu sách vở: 空 trong 有空 (rảnh) là kòng, 谁 khi nói là shéi, 为 trong 因为 là wèi. */
const CONFIRMED_READINGS: ReadonlySet<string> = new Set(['空 kòng', '喂 wéi', '没 méi', '只 zhǐ', '谁 shéi', '为 wèi'])

/** So với pinyin-pro để dò lỗi gõ. Từ điển cũng có thể sai nên chỉ cảnh báo. */
function crossCheck({ where, hanzi, pinyin: written }: Checkable): Issue[] {
  const mine = splitPinyin(written)?.map((part) => part.text.toLowerCase()) ?? []
  const chars = hanziOnly(hanzi)
  const theirs = pinyin(chars.join(''), { type: 'array', toneSandhi: false })
  return mine.flatMap((syllable, index): Issue[] => {
    const other = theirs[index] ?? ''
    const isNeutralChoice = stripTone(syllable) === stripTone(other) && toneOf(syllable) === 5
    if (syllable === other || isNeutralChoice || CONFIRMED_READINGS.has(`${chars[index]} ${syllable}`)) return []
    return [{ level: 'warning', where, message: `"${chars[index]}" ghi ${syllable}, pinyin-pro đọc ${other}` }]
  })
}

function spokenItems(lesson: Lesson): Checkable[] {
  return [
    ...lesson.intro.flatMap((card, cardIndex) =>
      card.examples.map((example, index) => ({
        ...example,
        where: `${lesson.id}/intro[${cardIndex}].examples[${index}]`,
      })),
    ),
    ...lesson.phrases.map((phrase) => ({ ...phrase, where: phrase.id })),
    ...lesson.dialogue.lines.map((line) => ({ ...line, where: line.id })),
  ]
}

const stages = load('content/stages.json', stagesSchema) ?? []
const tones = load('content/drills/tones.json', toneDrillSchema) ?? []
const pairs = load('content/drills/pairs.json', pairDrillSchema) ?? []
const letters = load('content/letters.json', lettersSchema) ?? []
const story = load('content/story.json', storySchema) ?? []
const situations = load('content/situations.json', situationsSchema) ?? []
const replies = load('content/replies.json', repliesSchema) ?? []
const overheard = [...(load('content/overheard.json', overheardSchema) ?? []), ...(load('content/messages.json', overheardSchema) ?? [])]
const calls = load('content/calls.json', callsSchema) ?? []
const missions = load('content/missions.json', missionsSchema) ?? []
const patterns = load('content/patterns.json', patternsSchema) ?? []
const lessons = readdirSync(LESSON_DIR)
  .filter((name) => name.endsWith('.json'))
  .sort()
  .map((name) => load(`content/lessons/${name}`, lessonSchema))
  .filter((lesson): lesson is Lesson => lesson !== null)

for (const lesson of lessons) {
  report(validateLesson(lesson))
  report(validateEpisode(lesson, story.find((episode) => episode.lesson === lesson.id)))
  const stage = stages.find((item) => item.id === lesson.stage)
  if (!stage?.lessons.some((item) => item.id === lesson.id)) {
    report([{ level: 'error', where: lesson.id, message: `chưa có trong stages.json ở chặng "${lesson.stage}"` }])
  }
}

report(validateSituations(situations, lessons.flatMap((lesson) => lesson.phrases).map((phrase) => phrase.id)))
report(validateReplies(replies, lessons.flatMap(({ phrases, dialogue }) => [...phrases, ...dialogue.lines]).map(({ id }) => id)))

for (const set of tones) {
  if (set.sounds.map((sound) => toneOf(sound.pinyin)).join('') !== '1234') {
    report([{ level: 'error', where: set.id, message: 'bộ thanh phải xếp đúng thứ tự 1, 2, 3, 4' }])
  }
  if (new Set(set.sounds.map((sound) => stripTone(sound.pinyin))).size !== 1) {
    report([{ level: 'error', where: set.id, message: 'các âm trong bộ thanh phải cùng vần' }])
  }
}

const drillSounds = [...tones, ...pairs].flatMap((set) => set.sounds).map((sound) => ({ ...sound, where: sound.id }))
drillSounds.forEach((sound) => report(validateSpoken(sound.where, { ...sound, sandhi: [] })))

const overheardLines = overheard.flatMap((item) => item.lines).map((line) => ({ ...line, where: line.id }))
overheardLines.forEach((line) => report(validateSpoken(line.where, line)))
for (const { lesson, questions, lines, words = [] } of overheard) {
  const where = `overheard/${lesson}`
  for (const word of words) {
    const item = { ...word, sandhi: [], audio: { normal: null, slow: null }, where: `${where}/${word.hanzi}` }
    report([...validateSpoken(item.where, item), ...crossCheck(item)])
    if (!lines.some(({ hanzi }) => hanzi.includes(word.hanzi))) report([{ level: 'error', where: item.where, message: 'từ không có trong đoạn' }])
  }
  if (!lessons.some((item) => item.id === lesson)) report([{ level: 'error', where, message: 'bài không tồn tại' }])
  const hasRepeat = questions.some(({ answer, wrong }) => new Set([answer, ...wrong]).size !== wrong.length + 1)
  if (hasRepeat) report([{ level: 'error', where, message: 'có câu hỏi trùng đáp án' }])
  const strays = questions.filter((question) => !lines.some(({ id }) => id === question.line))
  report(strays.map(({ line }) => ({ level: 'error', where, message: `câu có đáp án "${line}" không nằm trong đoạn` })))
}

const sayable = [...lessons.flatMap(({ phrases, dialogue }) => [...phrases, ...dialogue.lines]), ...overheardLines]
const sayableIds = sayable.map(({ id }) => id)
report(validateMissions(missions, sayableIds))
report(validateCalls(calls, sayableIds))

const letterExamples = letters.flatMap((rule) => rule.examples.map((example) => ({ ...example, where: `letters/${rule.id}/${example.hanzi}` })))
letterExamples.forEach((item) => report(validateSpoken(item.where, item)))
for (const rule of letters) {
  const strays = rule.examples.filter(({ pinyin: written }) => rulesIn(written, [rule]).length === 0)
  report(strays.map(({ hanzi }) => ({ level: 'error', where: `letters/${rule.id}`, message: `ví dụ "${hanzi}" không có chữ này` })))
}

const everything: Checkable[] = [...lessons.flatMap(spokenItems), ...drillSounds, ...overheardLines, ...letterExamples]
everything.forEach((item) => report([...checkAudio(item), ...crossCheck(item)]))

const phraseIds = new Set(lessons.flatMap((lesson) => lesson.phrases).map((phrase) => phrase.id))
for (const pattern of patterns) {
  if (!phraseIds.has(pattern.phrase)) {
    report([{ level: 'error', where: `patterns/${pattern.id}`, message: `câu "${pattern.phrase}" không tồn tại` }])
  }
  for (const word of pattern.words) {
    const item = { ...buildSentence(pattern, word), where: `patterns/${pattern.id}/${word.hanzi}` }
    report([...validateSpoken(item.where, item), ...crossCheck(item)])
  }
}

for (const line of load('content/about.json', aboutSchema) ?? []) {
  if (line.question) {
    const item = { ...line.question, audio: NO_AUDIO, where: `about/${line.id}/câu hỏi` }
    report([...validateSpoken(item.where, item), ...crossCheck(item)])
  }
  for (const word of line.ask === null ? [NO_WORD] : line.words) {
    const item = { ...buildSentence(line, word), where: `about/${line.id}/${word.hanzi}` }
    report([...validateSpoken(item.where, item), ...crossCheck(item)])
  }
}

const ids = [
  ...lessons.map((lesson) => lesson.id),
  ...lessons.flatMap((lesson) => [...lesson.phrases, ...lesson.dialogue.lines].map((item) => item.id)),
  ...drillSounds.map((sound) => sound.id),
  ...patterns.map((pattern) => pattern.id),
  ...letters.map((rule) => `letters/${rule.id}`),
  ...overheardLines.map((line) => line.id),
]
report(findDuplicates(ids).map((id) => ({ level: 'error', where: id, message: 'id bị trùng' })))
report(
  findDuplicates(lessons.map((lesson) => String(lesson.order))).map((order) => ({
    level: 'error',
    where: `order ${order}`,
    message: 'hai bài trùng thứ tự',
  })),
)

const errors = issueList.filter((issue) => issue.level === 'error')
const warnings = issueList.filter((issue) => issue.level === 'warning')
warnings.forEach((issue) => console.warn(`CẢNH BÁO  ${issue.where}: ${issue.message}`))
errors.forEach((issue) => console.error(`LỖI       ${issue.where}: ${issue.message}`))

const needsNative = [...lessons.flatMap((lesson) => [...lesson.phrases, ...lesson.dialogue.lines]), ...overheardLines]
  .filter((item) => item.review.status === 'can-kiem-tra')
if (needsNative.length > 0) {
  console.log('\nCần người bản xứ kiểm tra:')
  needsNative.forEach((item) => console.log(`  ${item.id}  ${item.hanzi}  ${item.review.reason}`))
}

const missingAudio = everything.filter((item) => item.audio.normal === null).length
console.log(
  `\n${lessons.length} bài, ${everything.length} mục âm thanh (${missingAudio} mục chưa có mp3), ` +
    `${errors.length} lỗi, ${warnings.length} cảnh báo.`,
)
process.exitCode = errors.length > 0 ? 1 : 0
