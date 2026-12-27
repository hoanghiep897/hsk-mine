import { hanziOnly, splitPinyin, stripTone, toneOf } from './pinyin'
import type { Episode, Lesson, Reply, Sandhi, Situation } from './schema'

export type Issue = { level: 'error' | 'warning'; where: string; message: string }

type Spoken = { hanzi: string; pinyin: string; sandhi: readonly Sandhi[] }

const error = (where: string, message: string): Issue => ({ level: 'error', where, message })
const warning = (where: string, message: string): Issue => ({ level: 'warning', where, message })

const EXPECTED_SPOKEN_TONE: Readonly<Record<Sandhi['rule'], number>> = {
  '3-3': 2,
  'bu-4': 2,
  'yi-4': 2,
  'yi-123': 4,
}

/** 一 giữ thanh 1 trong số thứ tự, hàng đơn vị và tên ngày: 第一, 十一, 周一, 星期一. */
const KEEPS_YI_AFTER = new Set(['第', '十', '周', '期'])
/** Tên tháng và ngày trong tháng cũng vậy: 一月, 一号. */
const KEEPS_YI_BEFORE = new Set(['月', '号'])

/** Chỉ số các âm tiết đứng ngay sau dấu câu: biến điệu không bắc qua chỗ ngắt. */
function breakIndexes(hanzi: string): ReadonlySet<number> {
  const segments = hanzi.split(/[，。？！、；：,.?!;:\s]+/).filter(Boolean)
  const starts = segments.reduce<number[]>(
    (acc, segment) => [...acc, (acc.at(-1) ?? 0) + hanziOnly(segment).length],
    [],
  )
  return new Set(starts)
}

function checkAnnotations(where: string, syllables: readonly string[], sandhi: readonly Sandhi[]): Issue[] {
  return sandhi.flatMap((item) => {
    const original = syllables[item.index]
    if (original === undefined) return [error(where, `sandhi.index ${item.index} nằm ngoài câu`)]
    if (stripTone(original) !== stripTone(item.spoken)) {
      return [error(where, `sandhi "${item.spoken}" không khớp âm tiết gốc "${original}"`)]
    }
    if (toneOf(item.spoken) !== EXPECTED_SPOKEN_TONE[item.rule]) {
      return [error(where, `sandhi "${item.spoken}" sai thanh theo quy tắc ${item.rule}`)]
    }
    return []
  })
}

function checkBuYi(
  where: string,
  chars: readonly string[],
  tones: readonly number[],
  annotated: ReadonlySet<number>,
  breaks: ReadonlySet<number>,
): Issue[] {
  return chars.flatMap((char, index) => {
    const isLast = index === chars.length - 1 || breaks.has(index + 1)
    if (isLast || annotated.has(index)) return []
    if (char === '不' && tones[index] === 4 && tones[index + 1] === 4) {
      return [error(where, `thiếu chú thích biến điệu cho 不 ở vị trí ${index}`)]
    }
    if (char !== '一' || KEEPS_YI_AFTER.has(chars[index - 1]) || KEEPS_YI_BEFORE.has(chars[index + 1])) return []
    // Còn trường hợp đọc từng số, nên chỉ cảnh báo.
    return [warning(where, `xem lại biến điệu của 一 ở vị trí ${index}`)]
  })
}

/** Mỗi chuỗi thanh 3 liền nhau phải có ít nhất một chú thích 3-3. */
function checkThirdTones(
  where: string,
  tones: readonly number[],
  annotated: ReadonlySet<number>,
  breaks: ReadonlySet<number>,
): Issue[] {
  const runs = tones.reduce<number[][]>((acc, tone, index) => {
    if (tone !== 3) return acc
    const last = acc.at(-1)
    const continues = last !== undefined && last.at(-1) === index - 1 && !breaks.has(index)
    return continues ? [...acc.slice(0, -1), [...last, index]] : [...acc, [index]]
  }, [])
  return runs
    .filter((run) => run.length > 1 && !run.slice(0, -1).some((index) => annotated.has(index)))
    .map((run) => error(where, `thiếu chú thích biến điệu 3-3 từ vị trí ${run[0]}`))
}

export function validateSpoken(where: string, item: Spoken): Issue[] {
  if (item.pinyin !== item.pinyin.normalize('NFC')) {
    return [error(where, 'pinyin phải ở dạng Unicode NFC')]
  }
  const syllables = splitPinyin(item.pinyin)?.map((part) => part.text)
  if (!syllables) return [error(where, `pinyin không hợp lệ: "${item.pinyin}"`)]

  const chars = hanziOnly(item.hanzi)
  if (chars.length !== syllables.length) {
    return [error(where, `${chars.length} chữ Hán nhưng ${syllables.length} âm tiết pinyin`)]
  }
  const tones = syllables.map(toneOf)
  if (tones.every((tone) => tone === 5)) return [error(where, `pinyin thiếu dấu thanh: "${item.pinyin}"`)]

  const annotated = new Set(item.sandhi.map((entry) => entry.index))
  const breaks = breakIndexes(item.hanzi)
  return [
    ...checkAnnotations(where, syllables, item.sandhi),
    ...checkBuYi(where, chars, tones, annotated, breaks),
    ...checkThirdTones(where, tones, annotated, breaks),
  ]
}

export function findDuplicates(ids: readonly string[]): string[] {
  return [...new Set(ids.filter((id, index) => ids.indexOf(id) !== index))]
}

export function validateLesson(lesson: Lesson): Issue[] {
  const { dialogue } = lesson
  const roleIds = dialogue.roles.map((role) => role.id)
  const hanzi = (text: string) => hanziOnly(text).join('')

  return [
    ...lesson.intro.flatMap((card, cardIndex) =>
      card.examples.flatMap((example, index) =>
        validateSpoken(`${lesson.id}/intro[${cardIndex}].examples[${index}]`, example),
      ),
    ),
    ...lesson.phrases.flatMap((phrase) => [
      ...validateSpoken(phrase.id, phrase),
      ...(phrase.stage === lesson.stage ? [] : [error(phrase.id, `stage phải là "${lesson.stage}"`)]),
      ...(phrase.hanviet.map((part) => part.hanzi).join('') === hanzi(phrase.hanzi)
        ? []
        : [error(phrase.id, 'hanviet không phủ đúng các chữ trong câu')]),
    ]),
    ...dialogue.lines.flatMap((line) => [
      ...validateSpoken(line.id, line),
      ...(roleIds.includes(line.role) ? [] : [error(line.id, `vai "${line.role}" không tồn tại`)]),
    ]),
    ...(roleIds.includes(dialogue.learnerRole)
      ? []
      : [error(`${lesson.id}/dialogue`, `learnerRole "${dialogue.learnerRole}" không tồn tại`)]),
  ]
}

/** Tình huống chỉ được trỏ tới câu có thật, và mỗi câu có nhiều nhất một tình huống. */
export function validateSituations(situations: readonly Situation[], phraseIds: readonly string[]): Issue[] {
  const known = new Set(phraseIds)
  return [
    ...situations.flatMap(({ phrase, alsoFits }) => [
      ...[phrase, ...alsoFits]
        .filter((id) => !known.has(id))
        .map((id) => error(`situations/${phrase}`, `câu "${id}" không tồn tại`)),
      ...(alsoFits.includes(phrase) ? [error(`situations/${phrase}`, 'alsoFits không được chứa chính câu đó')] : []),
    ]),
    ...findDuplicates(situations.map(({ phrase }) => phrase)).map((id) => error(`situations/${id}`, 'có hai tình huống')),
  ]
}

/** Câu gợi, câu đáp và câu nhiễu đều phải có thật và khác nhau. */
export function validateReplies(replies: readonly Reply[], ids: readonly string[]): Issue[] {
  const known = new Set(ids)
  return [
    ...replies.flatMap(({ prompt, reply, wrong }) => {
      const all = [prompt, reply, ...wrong]
      return [
        ...all.filter((id) => !known.has(id)).map((id) => error(`replies/${prompt}`, `câu "${id}" không tồn tại`)),
        ...findDuplicates(all).map((id) => error(`replies/${prompt}`, `câu "${id}" bị dùng hai lần`)),
      ]
    }),
    ...findDuplicates(replies.map(({ prompt }) => prompt)).map((id) => error(`replies/${id}`, 'có hai lượt đáp')),
  ]
}

/** Mỗi câu và mỗi mẹo của bài phải nằm trong đúng một chặng của tập truyện. */
export function validateEpisode(lesson: Lesson, episode: Episode | undefined): Issue[] {
  const where = `story/${lesson.id}`
  if (!episode) return [error(where, 'bài chưa có cốt truyện trong story.json')]
  const phrases = episode.legs.flatMap((leg) => leg.phrases)
  const tips = episode.legs.flatMap((leg) => leg.tips)
  const lessonPhrases = lesson.phrases.map((phrase) => phrase.id)
  return [
    ...lessonPhrases.filter((id) => !phrases.includes(id)).map((id) => error(where, `câu "${id}" chưa thuộc chặng nào`)),
    ...phrases.filter((id) => !lessonPhrases.includes(id)).map((id) => error(where, `câu "${id}" không có trong bài`)),
    ...findDuplicates(phrases).map((id) => error(where, `câu "${id}" nằm ở hai chặng`)),
    ...lesson.intro.flatMap((_, index) => (tips.includes(index) ? [] : [error(where, `mẹo ${index} chưa thuộc chặng nào`)])),
    ...tips.filter((index) => index >= lesson.intro.length).map((index) => error(where, `mẹo ${index} không có trong bài`)),
    ...findDuplicates(tips.map(String)).map((index) => error(where, `mẹo ${index} nằm ở hai chặng`)),
  ]
}
