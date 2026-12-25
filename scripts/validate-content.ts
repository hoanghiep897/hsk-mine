import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { pinyin } from 'pinyin-pro'
import type { ZodType } from 'zod'
import { hanziOnly, splitPinyin, stripTone, toneOf } from '../src/core/content/pinyin'
import {
  lessonSchema,
  pairDrillSchema,
  stagesSchema,
  toneDrillSchema,
  type AudioRef,
  type Lesson,
} from '../src/core/content/schema'
import { findDuplicates, validateLesson, validateSpoken, type Issue } from '../src/core/content/validate'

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

/** So với pinyin-pro để dò lỗi gõ. Từ điển cũng có thể sai nên chỉ cảnh báo. */
function crossCheck({ where, hanzi, pinyin: written }: Checkable): Issue[] {
  const mine = splitPinyin(written)?.map((part) => part.text.toLowerCase()) ?? []
  const chars = hanziOnly(hanzi)
  const theirs = pinyin(chars.join(''), { type: 'array', toneSandhi: false })
  return mine.flatMap((syllable, index): Issue[] => {
    const other = theirs[index] ?? ''
    const isNeutralChoice = stripTone(syllable) === stripTone(other) && toneOf(syllable) === 5
    if (syllable === other || isNeutralChoice) return []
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
const lessons = readdirSync(LESSON_DIR)
  .filter((name) => name.endsWith('.json'))
  .sort()
  .map((name) => load(`content/lessons/${name}`, lessonSchema))
  .filter((lesson): lesson is Lesson => lesson !== null)

for (const lesson of lessons) {
  report(validateLesson(lesson))
  const stage = stages.find((item) => item.id === lesson.stage)
  if (!stage?.lessons.some((item) => item.id === lesson.id)) {
    report([{ level: 'error', where: lesson.id, message: `chưa có trong stages.json ở chặng "${lesson.stage}"` }])
  }
}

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

const everything: Checkable[] = [...lessons.flatMap(spokenItems), ...drillSounds]
everything.forEach((item) => report([...checkAudio(item), ...crossCheck(item)]))

const ids = [
  ...lessons.map((lesson) => lesson.id),
  ...lessons.flatMap((lesson) => [...lesson.phrases, ...lesson.dialogue.lines].map((item) => item.id)),
  ...drillSounds.map((sound) => sound.id),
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

const needsNative = lessons
  .flatMap((lesson) => [...lesson.phrases, ...lesson.dialogue.lines])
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
