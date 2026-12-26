import { toneOf } from '../../core/content/pinyin'
import type { DrillSound } from '../../core/content/schema'
import { TONE_NAMES, ToneContour } from '../../ui/Pinyin'

export function ToneOption({ sound }: { sound: DrillSound }) {
  const tone = toneOf(sound.pinyin)
  return (
    <span className="flex items-center gap-4">
      <ToneContour tone={tone} className="h-6 w-12" />
      {TONE_NAMES[tone]}
    </span>
  )
}
