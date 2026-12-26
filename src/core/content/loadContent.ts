import pairsJson from '../../../content/drills/pairs.json'
import tonesJson from '../../../content/drills/tones.json'
import overheardJson from '../../../content/overheard.json'
import patternsJson from '../../../content/patterns.json'
import situationsJson from '../../../content/situations.json'
import stagesJson from '../../../content/stages.json'
import storyJson from '../../../content/story.json'
import {
  lessonSchema,
  situationsSchema,
  overheardSchema,
  pairDrillSchema,
  patternsSchema,
  stagesSchema,
  storySchema,
  toneDrillSchema,
  type Episode,
  type Lesson,
  type Overheard,
  type PairSet,
  type Pattern,
  type Phrase,
  type Situation,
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

export const situations: readonly Situation[] = situationsSchema.parse(situationsJson)

export const overheard: readonly Overheard[] = overheardSchema.parse(overheardJson)
export const patterns: readonly Pattern[] = patternsSchema.parse(patternsJson)

const phrasesById: ReadonlyMap<string, Phrase> = new Map(
  lessons.flatMap((lesson) => lesson.phrases).map((phrase) => [phrase.id, phrase]),
)

const episodes: readonly Episode[] = storySchema.parse(storyJson)

export function findEpisode(lessonId: string): Episode {
  const episode = episodes.find((item) => item.lesson === lessonId)
  if (!episode) throw new Error(`Thiếu cốt truyện cho bài "${lessonId}"`)
  return episode
}

export const findLesson = (id: string | undefined): Lesson | undefined => lessons.find((lesson) => lesson.id === id)
export const findPhrase = (id: string): Phrase | undefined => phrasesById.get(id)
