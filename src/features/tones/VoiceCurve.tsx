import { useEffect, useRef } from 'react'
import type { Tone } from '../../core/content/pinyin'
import type { PitchPoint } from '../../core/speech/pitch'
import type { ToneShape, VoiceMove } from '../../core/speech/toneShape'
import { Notice } from '../../ui/Notice'

export type SpokenTone = Exclude<Tone, 5>
export type VoiceReading = { curve: readonly PitchPoint[]; shape: ToneShape }

/** Dáng chuẩn của bốn thanh, tính bằng nửa cung quanh giữa giọng. */
const MODEL: Readonly<Record<SpokenTone, readonly number[]>> = { 1: [0, 0], 2: [-3, -2.5, 3.5], 3: [-0.5, -3.5, -3.5, 1.5], 4: [4.5, -4.5] }
const MOVES: Readonly<Record<VoiceMove, string>> = { bang: 'khá bằng', len: 'đi lên', xuong: 'đi xuống', trung: 'xuống rồi lên' }
const ADVICE: Readonly<Record<SpokenTone, string>> = {
  1: 'Thanh 1 cần cao và đều từ đầu tới cuối.',
  2: 'Thanh 2 cần đi lên ngay, như hỏi lại “Hả?”.',
  3: 'Thanh 3 cần xuống thật thấp, cuối âm mới hơi nhấc lên.',
  4: 'Thanh 4 cần rơi từ cao xuống, nhanh và gọn.',
}

const WIDTH = 300
const HEIGHT = 84
/** Nửa cung nhìn thấy được ở mỗi phía. Giọng đi rộng hơn thì thu nhỏ lại cho vừa. */
const REACH = 7

const middleOf = (heights: readonly number[]) => (Math.min(...heights) + Math.max(...heights)) / 2

function linePath(heights: readonly number[], reach: number): string {
  const middle = middleOf(heights)
  return heights
    .map((height, index) => {
      const x = 12 + (index / (heights.length - 1)) * (WIDTH - 24)
      const y = HEIGHT / 2 - ((height - middle) / reach) * (HEIGHT / 2 - 8)
      return `${index === 0 ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)}`
    })
    .join(' ')
}

/** Đường cao thấp của giọng vừa ghi, đặt trên dáng của thanh cần nói. */
export function VoiceCurve({ reading, tone }: { reading: VoiceReading | null; tone: SpokenTone }) {
  const box = useRef<HTMLElement>(null)
  // Máy xoay ngang thì đường giọng nằm dưới thanh đáy, phải kéo lên mới thấy.
  useEffect(() => {
    box.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
  }, [reading])
  if (!reading) {
    return (
      <Notice title="Chưa nghe rõ giọng bạn">
        <p>Nói to hơn, kéo dài âm một chút và để máy gần miệng.</p>
      </Notice>
    )
  }
  const { curve, shape } = reading
  const heights = curve.map(({ semitone }) => semitone)
  const reach = Math.max(REACH, (Math.max(...heights) - Math.min(...heights)) / 2)
  return (
    <section ref={box} role="status" className="scroll-mb-28 rounded-2xl bg-surface px-4 py-3">
      <p className={`text-lg font-bold ${shape.isExpected ? 'text-good' : ''}`}>
        {shape.isExpected && 'Đúng hướng! '}Giọng bạn {MOVES[shape.move]}
      </p>
      <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} className="my-1 w-full" fill="none" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d={linePath(MODEL[tone], reach)} className="stroke-line" strokeWidth="14" />
        <path d={linePath(heights, reach)} className={shape.isExpected ? 'stroke-good' : 'stroke-brand'} strokeWidth="4" />
      </svg>
      {!shape.isExpected && <p>{ADVICE[tone]}</p>}
      <p className="mt-1 text-sm text-muted">Nét mờ là dáng thanh {tone}. Đây chỉ là hướng giọng, không phải điểm phát âm.</p>
    </section>
  )
}
