import callsJson from '../../../content/calls.json'
import pairsJson from '../../../content/drills/pairs.json'
import tonesJson from '../../../content/drills/tones.json'
import lettersJson from '../../../content/letters.json'
import messagesJson from '../../../content/messages.json'
import missionsJson from '../../../content/missions.json'
import overheardJson from '../../../content/overheard.json'
import aboutJson from '../../../content/about.json'
import patternsJson from '../../../content/patterns.json'
import repliesJson from '../../../content/replies.json'
import situationsJson from '../../../content/situations.json'
import stagesJson from '../../../content/stages.json'
import storyJson from '../../../content/story.json'
import {
  callsSchema,
  lessonSchema,
  lettersSchema,
  situationsSchema,
  missionsSchema,
  overheardSchema,
  pairDrillSchema,
  aboutSchema,
  patternsSchema,
  repliesSchema,
  stagesSchema,
  storySchema,
  toneDrillSchema,
  type Call,
  type Episode,
  type Lesson,
  type LetterRule,
  type Mission,
  type Overheard,
  type PairSet,
  type AboutLine,
  type Pattern,
  type Phrase,
  type Reply,
  type Situation,
  type Stage,
  type ToneSet,
} from './schema'
import { indexLines } from '../practice/missions'
import { voiceDialogue, voiceOverheard } from './voices'

const lessonFiles = import.meta.glob<unknown>('../../../content/lessons/*.json', { eager: true, import: 'default' })

const episodes: readonly Episode[] = storySchema.parse(storyJson)

export function findEpisode(lessonId: string): Episode {
  const episode = episodes.find((item) => item.lesson === lessonId)
  if (!episode) throw new Error(`Thiếu cốt truyện cho bài "${lessonId}"`)
  return episode
}

export const lessons: readonly Lesson[] = Object.values(lessonFiles)
  .map((file) => lessonSchema.parse(file))
  .map((lesson) => voiceDialogue(lesson, findEpisode(lesson.id).partner))
  .toSorted((a, b) => a.order - b.order)

export const stages: readonly Stage[] = stagesSchema.parse(stagesJson)
export const toneSets: readonly ToneSet[] = toneDrillSchema.parse(tonesJson)
export const pairSets: readonly PairSet[] = pairDrillSchema.parse(pairsJson)

export const letterRules: readonly LetterRule[] = lettersSchema.parse(lettersJson)

export const situations: readonly Situation[] = situationsSchema.parse(situationsJson)

export const replies: readonly Reply[] = repliesSchema.parse(repliesJson)

export const overheard: readonly Overheard[] = overheardSchema.parse(overheardJson).map(voiceOverheard)
/** Tin nhắn thoại, loa thông báo và nhật ký của Minh: một người nói liền mạch. */
export const messages: readonly Overheard[] = overheardSchema.parse(messagesJson).map(voiceOverheard)
export const calls: readonly Call[] = callsSchema.parse(callsJson)
export const missions: readonly Mission[] = missionsSchema.parse(missionsJson)
/** Mọi câu nói được trong hội thoại, tra theo mã. */
export const lineIndex = indexLines(lessons, [...overheard, ...messages])
export const aboutMe: readonly AboutLine[] = aboutSchema.parse(aboutJson)
export const patterns: readonly Pattern[] = patternsSchema.parse(patternsJson)

const phrasesById: ReadonlyMap<string, Phrase> = new Map(
  lessons.flatMap((lesson) => lesson.phrases).map((phrase) => [phrase.id, phrase]),
)

export const findLesson = (id: string | undefined): Lesson | undefined => lessons.find((lesson) => lesson.id === id)
export const findPhrase = (id: string): Phrase | undefined => phrasesById.get(id)
