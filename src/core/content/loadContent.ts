import pairsJson from '../../../content/drills/pairs.json'
import tonesJson from '../../../content/drills/tones.json'
import stagesJson from '../../../content/stages.json'
import {
  lessonSchema,
  pairDrillSchema,
  stagesSchema,
  toneDrillSchema,
  type Lesson,
  type PairSet,
  type Phrase,
  type Stage,
  type ToneSet,
} from './schema'

const lessonFiles = import.meta.glob<unknown>('../../../content/lessons/*.json', { eager: true, import: 'default' })

export const lessons: readonly Lesson[] = Object.values(lessonFiles)
  .map((file) => lessonSchema.parse(file))
  .toSorted((a, b) => a.order - b.order)

export const stages: readonly Stage[] = stagesSchema.parse(stagesJson)
export const toneSets: readonly ToneSet[] = toneDrillSchema.parse(tonesJson)
export const pairSets: readonly PairSet[] = pairDrillSchema.parse(pairsJson)

const phrasesById: ReadonlyMap<string, Phrase> = new Map(
  lessons.flatMap((lesson) => lesson.phrases).map((phrase) => [phrase.id, phrase]),
)

export const findLesson = (id: string | undefined): Lesson | undefined => lessons.find((lesson) => lesson.id === id)
export const findPhrase = (id: string): Phrase | undefined => phrasesById.get(id)
