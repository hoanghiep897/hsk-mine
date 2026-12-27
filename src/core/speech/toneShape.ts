import type { Tone } from '../content/pinyin'
import type { PitchPoint } from './pitch'

/** Giọng đi thế nào trong một âm: bằng, lên, xuống, hoặc xuống rồi lên. */
export type VoiceMove = 'bang' | 'len' | 'xuong' | 'trung'
export type ToneShape = { move: VoiceMove; isExpected: boolean }

/** Dưới hai nửa cung thì tai gần như nghe thành bằng. */
const CLEAR_MOVE = 2
/** Hai đầu đường hay chao nên lấy trung vị của một đoạn ngắn. */
const EDGE_SHARE = 0.15
/** Thanh 2 cũng có thể hơi trũng lúc đầu. Trũng sâu vào giữa âm mới là thanh 3. */
const LATE_LOW = 0.35
/** Thanh 3 chỉ cần hạ chừng này trước khi nhấc lên. */
const DIP_FALL = 0.5

const median = (values: readonly number[]) => values.toSorted((a, b) => a - b)[Math.floor(values.length / 2)]

function measure(curve: readonly PitchPoint[]) {
  const heights = curve.map(({ semitone }) => semitone)
  const edge = Math.max(1, Math.round(heights.length * EDGE_SHARE))
  const low = Math.min(...heights)
  return {
    fall: median(heights.slice(0, edge)) - low,
    rise: median(heights.slice(-edge)) - low,
    lowAt: heights.indexOf(low) / heights.length,
  }
}

type Measured = ReturnType<typeof measure>

function moveOf({ fall, rise, lowAt }: Measured): VoiceMove {
  if (rise >= CLEAR_MOVE && lowAt >= LATE_LOW && fall >= DIP_FALL) return 'trung'
  if (rise >= CLEAR_MOVE && rise > fall) return 'len'
  if (fall >= CLEAR_MOVE) return 'xuong'
  return 'bang'
}

/** Thanh 3 nói một mình thì xuống rồi lên, trong câu thì chỉ xuống. Cả hai đều đúng. */
const EXPECTED: Readonly<Record<Exclude<Tone, 5>, readonly VoiceMove[]>> = {
  1: ['bang'],
  2: ['len'],
  3: ['trung', 'xuong'],
  4: ['xuong'],
}

/** Đối chiếu hướng đi của giọng với thanh cần nói. Chỉ nói về hướng, không phải điểm phát âm. */
export function toneShape(curve: readonly PitchPoint[], tone: Exclude<Tone, 5>): ToneShape | null {
  if (curve.length === 0) return null
  const move = moveOf(measure(curve))
  return { move, isExpected: EXPECTED[tone].includes(move) }
}
