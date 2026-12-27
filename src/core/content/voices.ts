import type { Lesson, Overheard, Partner, Utterance } from './schema'

/** Giọng cao thấp của từng người. Máy thường chỉ có một giọng Trung, đọc y hệt nhau thì không biết ai đang nói. */
const PITCHES: Readonly<Record<Partner | 'minh', number>> = {
  minh: 0.92,
  vuong: 0.75,
  'tai-xe': 0.73,
  'nguoi-ban': 0.78,
  'duoc-si': 0.83,
  khach: 1.02,
  'le-tan': 1.12,
  lan: 1.05,
  'phuc-vu': 1.12,
  'nhan-vien': 1.17,
  tran: 1.08,
}

/** Gắn độ cao giọng vào từng lời thoại của bài. File thu âm thì phát nguyên, không đổi giọng. */
export function voiceDialogue(lesson: Lesson, partner: Partner): Lesson {
  const { dialogue } = lesson
  const lines = dialogue.lines.map((line) => ({ ...line, pitch: line.pitch ?? PITCHES[line.role === dialogue.learnerRole ? 'minh' : partner] }))
  return { ...lesson, dialogue: { ...dialogue, lines } }
}

/** Câu học vốn đọc giọng thường. Khi người kia nói câu đó thì dùng giọng của họ. */
export const voiceAs = (line: Utterance & { pitch?: number }, partner: Partner): Utterance & { pitch?: number } => ({ ...line, pitch: line.pitch ?? PITCHES[partner] })

export function voiceOverheard(item: Overheard): Overheard {
  const pitchOf = (speaker: string) => {
    const character = item.speakers.find(({ id }) => id === speaker)?.character
    return character && PITCHES[character]
  }
  return { ...item, lines: item.lines.map((line) => ({ ...line, pitch: line.pitch ?? pitchOf(line.speaker) })) }
}
