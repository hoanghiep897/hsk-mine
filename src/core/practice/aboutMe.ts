import type { AboutLine, PatternWord } from '../content/schema'
import { buildSentence, NO_AUDIO, type BuiltSentence } from './patterns'
import { shuffle, type Random } from './quiz'

/** Từ rỗng, cho câu không có chỗ trống. */
export const NO_WORD: PatternWord = { hanzi: '', pinyin: '', meaning: '' }

/** Mã câu và chữ Hán của từ đã chọn. */
export type AboutAnswers = Readonly<Record<string, string>>
export type SpeechLine = BuiltSentence & { id: string }

/** Ghép bài tự giới thiệu. Câu chưa chọn, hoặc từ đã chọn không còn trong danh sách, thì bỏ khỏi bài. */
export function buildSpeech(lines: readonly AboutLine[], answers: AboutAnswers): SpeechLine[] {
  return lines.flatMap((line) => {
    const word = line.ask === null ? NO_WORD : line.words.find(({ hanzi }) => hanzi === answers[line.id])
    return word ? [{ ...buildSentence(line, word), id: `about-${line.id}` }] : []
  })
}

/** Đã chọn ít nhất một câu về mình. */
export const hasAnswers = (lines: readonly AboutLine[], answers: AboutAnswers): boolean =>
  lines.some(({ ask, id, words }) => ask !== null && words.some(({ hanzi }) => hanzi === answers[id]))

export type InterviewItem = { id: string; question: Omit<SpeechLine, 'id'>; sentence: SpeechLine }

/** Người khác hỏi, mình đáp bằng câu của chính mình. Chỉ hỏi những điều đã có trong bài. */
export function interviewItems(lines: readonly AboutLine[], answers: AboutAnswers, random: Random = Math.random): InterviewItem[] {
  const speech = buildSpeech(lines, answers)
  const items = lines.flatMap(({ id, question }) => {
    const sentence = speech.find((line) => line.id === `about-${id}`)
    return question && sentence ? [{ id: `hoi-${id}`, question: { ...question, audio: NO_AUDIO }, sentence }] : []
  })
  return shuffle(items, random)
}
