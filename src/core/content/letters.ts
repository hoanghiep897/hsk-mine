import { splitPinyin, stripTone } from './pinyin'
import type { LetterRule } from './schema'

/** Các chữ dễ đọc sai có trong câu, giữ thứ tự của danh sách. */
export function rulesIn(pinyin: string, rules: readonly LetterRule[]): LetterRule[] {
  const syllables = (splitPinyin(pinyin) ?? []).map(({ text }) => stripTone(text))
  return rules.filter(({ match }) => {
    const pattern = new RegExp(match, 'u')
    return syllables.some((syllable) => pattern.test(syllable))
  })
}
