import { pairSets, patterns, toneSets } from '../../core/content/loadContent'
import type { DrillSound, PairSet } from '../../core/content/schema'
import { buildSetQuestions, shuffle, type Question } from '../../core/practice/quiz'
import type { TonePair } from '../../core/practice/toneMix'
import { toneMixesOf, twoSyllableWords, wordToneQuestions, type WordToneQuestion } from '../../core/practice/wordTones'
import type { Clip } from '../../platform/audio/types'
import type { SpeakResult } from './ToneSpeakQuiz'
import { tonesOf, type SoundMiss, type ToneQuizMode } from './ToneQuiz'
import { clipOf, type WordMiss } from './WordToneQuiz'

const QUESTION_COUNT = 10
const SPEAK_SETS = 2

/** Kết quả một lượt: các âm đã nhầm để nghe lại, và những thanh đã lẫn với nhau. */
export type Missed = { score: string; heading: string; sounds: readonly { pinyin: string; clip: Clip }[]; mixes: readonly TonePair[] }
type RoundBase = { title: string; again: () => Round; missed: Missed | null }
export type SoundRound = RoundBase & { mode: ToneQuizMode; questions: readonly Question<DrillSound>[] }
export type WordRound = RoundBase & { mode: 'tu'; questions: readonly WordToneQuestion[] }
export type SpeakRound = RoundBase & { mode: 'noi'; questions: readonly DrillSound[] }
export type Round = SoundRound | WordRound | SpeakRound

export const startTones = (): SoundRound => ({
  mode: 'thanh',
  title: 'Nghe và chọn thanh',
  again: startTones,
  questions: buildSetQuestions(toneSets, QUESTION_COUNT),
  missed: null,
})

export const startPairs = (group: PairSet['group']): SoundRound => ({
  mode: 'cap-am',
  title: `Phân biệt ${group}`,
  again: () => startPairs(group),
  questions: buildSetQuestions(pairSets.filter((set) => set.group === group), QUESTION_COUNT),
  missed: null,
})

export const WORD_TITLE = 'Thanh trong từ hai âm'
const toneWords = twoSyllableWords(patterns)
export const startWords = (): WordRound => ({
  mode: 'tu',
  title: WORD_TITLE,
  again: startWords,
  questions: wordToneQuestions(toneWords, QUESTION_COUNT),
  missed: null,
})

export const SPEAK_TITLE = 'Tập nói bốn thanh'
/** Mỗi lượt đủ bốn thanh, mỗi thanh hai lần. */
export const startSpeaking = (): SpeakRound => ({
  mode: 'noi',
  title: SPEAK_TITLE,
  again: startSpeaking,
  questions: shuffle(shuffle(toneSets).slice(0, SPEAK_SETS).flatMap((set) => set.sounds)),
  missed: null,
})

const HEARD_WRONG = 'Nghe lại âm đã nhầm'
const scoreOf = (missed: readonly unknown[]) => `Đúng ${QUESTION_COUNT - missed.length}/${QUESTION_COUNT}`

export const missedSounds = (missed: readonly SoundMiss[]): Missed => ({
  score: scoreOf(missed),
  heading: HEARD_WRONG,
  sounds: [...new Set(missed.map(({ target }) => target))].map((sound) => ({ pinyin: sound.pinyin, clip: sound })),
  mixes: missed.map(tonesOf),
})

export const missedWords = (missed: readonly WordMiss[]): Missed => ({
  score: scoreOf(missed),
  heading: HEARD_WRONG,
  sounds: missed.map(({ word }) => ({ pinyin: word.pinyin, clip: clipOf(word) })),
  mixes: missed.flatMap(({ word, chosen }) => toneMixesOf(word.tones, chosen)),
})

export const unspokenSounds = ({ measured, missed }: SpeakResult): Missed => ({
  score: measured === 0 ? 'Nói xong cả lượt' : `Giọng đi đúng hướng ${measured - missed.length}/${measured} âm`,
  heading: 'Nên nói lại các âm này',
  sounds: missed.map((sound) => ({ pinyin: sound.pinyin, clip: sound })),
  mixes: [],
})
