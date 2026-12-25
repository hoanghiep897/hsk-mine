import type { Sandhi } from './schema'

export type Tone = 1 | 2 | 3 | 4 | 5

export type Syllable = {
  /** Cách viết theo thanh gốc, giữ nguyên hoa/thường. */
  text: string
  tone: Tone
  /** Cách đọc thật nếu có biến điệu. */
  spoken: string
  spokenTone: Tone
  hasSandhi: boolean
  /** Âm tiết đứng đầu một từ (để chèn khoảng cách khi hiển thị). */
  startsWord: boolean
  /** Dấu câu đứng ngay sau âm tiết. */
  punctuation: string
}

type SyllablePart = Pick<Syllable, 'text' | 'startsWord' | 'punctuation'>

const COMBINING_TONES: Readonly<Record<string, Tone>> = {
  '\u0304': 1,
  '\u0301': 2,
  '\u030c': 3,
  '\u0300': 4,
}
const TONE_MARKS = /[\u0304\u0301\u030c\u0300]/g
const INITIALS = 'zh|ch|sh|[bpmfdtnlgkhjqxrzcsyw]'
const FINALS =
  'iang|iong|uang|ueng|iao|ian|ing|ang|eng|ong|uai|uan|üan|ai|ei|ao|ou|an|en|er|ia|ie|iu|in|ua|uo|ui|un|üe|ue|ün|a|o|e|i|u|ü'
const SYLLABLE = new RegExp(`^(?:${INITIALS})?(?:${FINALS})$`)
const MAX_SYLLABLE_LENGTH = 6
const HANZI = /\p{Script=Han}/u

export function toneOf(syllable: string): Tone {
  const mark = [...syllable.normalize('NFD')].find((char) => char in COMBINING_TONES)
  return mark ? COMBINING_TONES[mark] : 5
}

export function stripTone(syllable: string): string {
  return syllable.normalize('NFD').replace(TONE_MARKS, '').normalize('NFC').toLowerCase()
}

export function hanziOnly(text: string): string[] {
  return [...text].filter((char) => HANZI.test(char))
}

/** Tách một từ pinyin viết liền. Âm tiết giữa từ phải có phụ âm đầu, nếu không phải dùng dấu '. */
function splitWord(word: string): string[] | null {
  if (word === '') return []
  for (let length = Math.min(MAX_SYLLABLE_LENGTH, word.length); length > 0; length--) {
    const head = word.slice(0, length)
    if (!SYLLABLE.test(stripTone(head))) continue
    const rest = word.slice(length)
    if (rest !== '' && !/^[bpmfdtnlgkhjqxrzcsyw]/.test(stripTone(rest))) continue
    const tail = splitWord(rest)
    if (tail) return [head, ...tail]
  }
  return null
}

export function splitPinyin(pinyin: string): SyllablePart[] | null {
  const words = [...pinyin.normalize('NFC').matchAll(/([\p{L}']+)([^\p{L}'\s]*)/gu)]

  const result: SyllablePart[] = []
  for (const [, word, punctuation] of words) {
    const parts = word.split("'").map(splitWord)
    if (parts.some((part) => part === null)) return null
    const syllables = parts.flatMap((part) => part ?? [])
    result.push(
      ...syllables.map((text, index) => ({
        text,
        startsWord: index === 0,
        punctuation: index === syllables.length - 1 ? punctuation : '',
      })),
    )
  }
  return result
}

export function toSyllables(pinyin: string, sandhi: readonly Sandhi[]): Syllable[] {
  const parts = splitPinyin(pinyin)
  if (!parts) throw new Error(`Không tách được pinyin: "${pinyin}"`)
  return parts.map(({ text, startsWord, punctuation }, index) => {
    const spoken = sandhi.find((item) => item.index === index)?.spoken ?? text
    return {
      text,
      startsWord,
      punctuation,
      tone: toneOf(text),
      spoken,
      spokenTone: toneOf(spoken),
      hasSandhi: spoken !== text,
    }
  })
}
